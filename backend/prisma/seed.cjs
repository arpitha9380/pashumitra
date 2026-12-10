"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const sync_1 = require("csv-parse/sync");

function createClient() {
    const dbUrl = process.env.DATABASE_URL || '';
    if (dbUrl.startsWith('file:')) {
        const { PrismaClient: SqliteClient } = require('./client-sqlite/index.js');
        return new SqliteClient({ datasources: { db: { url: dbUrl } } });
    }
    return new client_1.PrismaClient();
}

const prisma = createClient();

function buildMonitoringSvgDataUrl(title, subtitle, accent) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <rect width="640" height="360" fill="#F6F8F5"/>
  <rect x="24" y="24" width="592" height="312" rx="18" fill="#FFFFFF" stroke="#DDE5DE" stroke-width="3"/>
  <rect x="44" y="48" width="12" height="72" rx="6" fill="${accent}"/>
  <text x="74" y="78" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#17201A">${title}</text>
  <text x="74" y="110" font-family="Arial, sans-serif" font-size="16" fill="#647067">${subtitle}</text>
  <rect x="44" y="150" width="552" height="150" rx="12" fill="#EEF5F0"/>
  <text x="320" y="232" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="bold" fill="#15803D">PashuMitra Farm Monitoring Evidence</text>
</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

async function main() {
    console.log('--- Starting Idempotent PashuMitra Database Seeding ---');

    // 1. Upsert Demo Users (preserves existing registered accounts)
    const farmerPasswordHash = await bcryptjs_1.default.hash('Farmer@123', 10);
    const adminPasswordHash = await bcryptjs_1.default.hash('Admin@123', 10);
    const managerPasswordHash = await bcryptjs_1.default.hash('Manager@123', 10);

    const demoFarmer = await prisma.user.upsert({
        where: { email: 'farmer@example.com' },
        update: {},
        create: {
            name: 'Suresh Gowda',
            email: 'farmer@example.com',
            passwordHash: farmerPasswordHash,
            phone: '+91 98765 43210',
            role: 'FARMER',
            isActive: true,
        },
    });

    const demoAdmin = await prisma.user.upsert({
        where: { email: 'admin@example.com' },
        update: {},
        create: {
            name: 'Dr. Anand Kumar (Super Admin)',
            email: 'admin@example.com',
            passwordHash: adminPasswordHash,
            phone: '+91 91234 56789',
            role: 'SUPER_ADMIN',
            isActive: true,
        },
    });

    const demoManager = await prisma.user.upsert({
        where: { email: 'manager@example.com' },
        update: {},
        create: {
            name: 'Ramesh Patil (Farm Manager)',
            email: 'manager@example.com',
            passwordHash: managerPasswordHash,
            phone: '+91 98450 11223',
            role: 'FARM_MANAGER',
            isActive: true,
        },
    });

    console.log(`Demo Users Ready: ${demoFarmer.email}, ${demoAdmin.email}, ${demoManager.email}`);

    // 2. Ensure Demo Farms with per-farm milkPricePerLiter
    const farmData = [
        { name: 'Green Valley Dairy Farm', location: 'Near Mysuru Palace Road', district: 'Mysuru', state: 'Karnataka', pincode: '570001', totalArea: 15.5, milkPricePerLiter: 54 },
        { name: 'Cauvery River Cattle Farm', location: 'Srirangapatna Bypass', district: 'Mandya', state: 'Karnataka', pincode: '571401', totalArea: 22.0, milkPricePerLiter: 52 },
        { name: 'Hassan Hilltop Dairy', location: 'B.H. Road', district: 'Hassan', state: 'Karnataka', pincode: '573201', totalArea: 18.2, milkPricePerLiter: 50 },
        { name: 'Nandi View Livestock', location: 'Devanahalli Highway', district: 'Bengaluru Rural', state: 'Karnataka', pincode: '562110', totalArea: 12.0, milkPricePerLiter: 55 },
        { name: 'Chamarajanagar Organic Farm', location: 'Gundlupet Main Road', district: 'Chamarajanagar', state: 'Karnataka', pincode: '571313', totalArea: 30.0, milkPricePerLiter: 56 }
    ];

    const createdFarms = [];
    for (const f of farmData) {
        const existing = await prisma.farm.findFirst({
            where: { userId: demoFarmer.id, name: f.name }
        });
        if (existing) {
            createdFarms.push(existing);
        }
        else {
            const created = await prisma.farm.create({
                data: { ...f, userId: demoFarmer.id }
            });
            createdFarms.push(created);
        }
    }
    console.log(`Demo Farms Ready: ${createdFarms.length}`);

    const datasetDir = path_1.default.join(__dirname, '../../dataset');
    function readCsv(filename) {
        const filePath = path_1.default.join(datasetDir, filename);
        if (!fs_1.default.existsSync(filePath)) {
            return [];
        }
        const content = fs_1.default.readFileSync(filePath, 'utf-8');
        return (0, sync_1.parse)(content, { columns: true, skip_empty_lines: true, trim: true });
    }

    // 3. Idempotent CSV Import (only runs when demo farms have 0 animals)
    const existingFarmAnimalsCount = await prisma.animal.count({
        where: { farmId: { in: createdFarms.map((f) => f.id) } }
    });

    if (existingFarmAnimalsCount === 0) {
        const animalsRows = readCsv('animals.csv');
        console.log(`Importing ${animalsRows.length} animals...`);
        const animalIdMap = new Map();
        for (const row of animalsRows) {
            const csvId = parseInt(row.id, 10);
            const csvFarmIdx = parseInt(row.farmId, 10) - 1;
            const targetFarm = createdFarms[csvFarmIdx] || createdFarms[0];
            const existingTag = await prisma.animal.findUnique({
                where: { farmId_tagNumber: { farmId: targetFarm.id, tagNumber: row.tagNumber } }
            });
            if (existingTag) {
                animalIdMap.set(csvId, existingTag.id);
                continue;
            }
            const animal = await prisma.animal.create({
                data: {
                    farmId: targetFarm.id,
                    tagNumber: row.tagNumber,
                    name: row.name,
                    species: row.species,
                    breed: row.breed,
                    gender: row.gender,
                    dateOfBirth: new Date(row.dateOfBirth),
                    weight: parseFloat(row.weight),
                    color: row.color,
                    purchaseDate: new Date(row.purchaseDate),
                    purchasePrice: parseFloat(row.purchasePrice),
                    status: row.status,
                }
            });
            animalIdMap.set(csvId, animal.id);
        }

        for (const row of readCsv('vaccinations.csv')) {
            const dbAnimalId = animalIdMap.get(parseInt(row.animalId, 10));
            if (!dbAnimalId) continue;
            await prisma.vaccination.create({
                data: {
                    animalId: dbAnimalId,
                    vaccineName: row.vaccineName,
                    vaccinationDate: new Date(row.vaccinationDate),
                    nextDueDate: new Date(row.nextDueDate),
                    veterinarian: row.veterinarian,
                    notes: row.notes || null,
                }
            });
        }

        for (const row of readCsv('health_records.csv')) {
            const dbAnimalId = animalIdMap.get(parseInt(row.animalId, 10));
            if (!dbAnimalId) continue;
            await prisma.healthRecord.create({
                data: {
                    animalId: dbAnimalId,
                    recordDate: new Date(row.recordDate),
                    condition: row.condition,
                    symptoms: row.symptoms,
                    diagnosis: row.diagnosis,
                    treatment: row.treatment,
                    medicine: row.medicine,
                    veterinarian: row.veterinarian,
                    notes: row.notes || null,
                }
            });
        }

        for (const row of readCsv('feed_records.csv')) {
            const dbAnimalId = animalIdMap.get(parseInt(row.animalId, 10));
            if (!dbAnimalId) continue;
            await prisma.feedRecord.create({
                data: {
                    animalId: dbAnimalId,
                    feedDate: new Date(row.feedDate),
                    feedType: row.feedType,
                    quantityKg: parseFloat(row.quantityKg),
                    cost: parseFloat(row.cost),
                    notes: row.notes || null,
                }
            });
        }

        for (const row of readCsv('milk_production.csv')) {
            const dbAnimalId = animalIdMap.get(parseInt(row.animalId, 10));
            if (!dbAnimalId) continue;
            const morningLiters = parseFloat(row.morningLiters);
            const eveningLiters = parseFloat(row.eveningLiters);
            await prisma.milkProduction.create({
                data: {
                    animalId: dbAnimalId,
                    productionDate: new Date(row.productionDate),
                    morningLiters,
                    eveningLiters,
                    totalLiters: morningLiters + eveningLiters,
                    quality: row.quality || 'GOOD',
                    notes: row.notes || null,
                }
            });
        }

        for (const row of readCsv('breeding_records.csv')) {
            const dbAnimalId = animalIdMap.get(parseInt(row.animalId, 10));
            if (!dbAnimalId) continue;
            await prisma.breedingRecord.create({
                data: {
                    animalId: dbAnimalId,
                    breedingDate: new Date(row.breedingDate),
                    method: row.method,
                    bullBreed: row.bullBreed,
                    pregnancyStatus: row.pregnancyStatus,
                    expectedDeliveryDate: row.expectedDeliveryDate ? new Date(row.expectedDeliveryDate) : null,
                    actualDeliveryDate: row.actualDeliveryDate ? new Date(row.actualDeliveryDate) : null,
                    offspringCount: row.offspringCount ? parseInt(row.offspringCount, 10) : 0,
                    notes: row.notes || null,
                }
            });
        }

        for (const row of readCsv('expenses.csv')) {
            const csvFarmIdx = parseInt(row.farmId, 10) - 1;
            const targetFarm = createdFarms[csvFarmIdx] || createdFarms[0];
            await prisma.expense.create({
                data: {
                    farmId: targetFarm.id,
                    expenseDate: new Date(row.expenseDate),
                    category: row.category,
                    description: row.description,
                    amount: parseFloat(row.amount),
                }
            });
        }

        for (const row of readCsv('animal_sales.csv')) {
            const dbAnimalId = animalIdMap.get(parseInt(row.animalId, 10));
            if (!dbAnimalId) continue;
            await prisma.animalSale.create({
                data: {
                    animalId: dbAnimalId,
                    saleDate: new Date(row.saleDate),
                    buyerName: row.buyerName,
                    salePrice: parseFloat(row.salePrice),
                    reason: row.reason || null,
                    notes: row.notes || null,
                }
            });
        }
    }

    // 4. Ensure recent 10-day milk/feed/expense logs exist for live analytics & Copilot
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const recentMilkCount = await prisma.milkProduction.count({
        where: { animal: { farmId: createdFarms[0].id }, productionDate: { gte: tenDaysAgo } },
    });

    if (recentMilkCount < 2) {
        const farmAnimals = await prisma.animal.findMany({
            where: { farmId: { in: [createdFarms[0].id, createdFarms[1].id] }, status: 'ACTIVE', gender: 'FEMALE' },
            take: 4,
        });
        for (const animal of farmAnimals) {
            for (let d = 5; d >= 0; d--) {
                const dt = new Date(Date.now() - d * 24 * 60 * 60 * 1000);
                const morning = Number((9.5 + (animal.id % 3) * 1.1).toFixed(2));
                const evening = Number((8.2 + (animal.id % 2) * 0.9).toFixed(2));
                await prisma.milkProduction.create({
                    data: {
                        animalId: animal.id,
                        productionDate: dt,
                        morningLiters: morning,
                        eveningLiters: evening,
                        totalLiters: Number((morning + evening).toFixed(2)),
                        quality: 'GOOD',
                        notes: 'Recent seeded milking session',
                    }
                });
                await prisma.feedRecord.create({
                    data: {
                        animalId: animal.id,
                        feedDate: dt,
                        feedType: d % 2 === 0 ? 'GREEN_FODDER' : 'CONCENTRATE',
                        quantityKg: 14.5,
                        cost: d % 2 === 0 ? 180 : 240,
                        notes: 'Recent seeded ration entry',
                    }
                });
            }
        }
        await prisma.expense.create({
            data: {
                farmId: createdFarms[0].id,
                expenseDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
                category: 'FEED',
                description: 'Mineral mixture & maize silage stock replenishment',
                amount: 6500,
            }
        });
    }

    // 5. Upsert Farm Assignments for demoManager (Farm 1 & Farm 2)
    for (const targetFarm of createdFarms.slice(0, 2)) {
        await prisma.farmAssignment.upsert({
            where: { userId_farmId: { userId: demoManager.id, farmId: targetFarm.id } },
            update: {},
            create: {
                userId: demoManager.id,
                farmId: targetFarm.id,
                role: 'FARM_MANAGER',
                canEditRecords: true,
                canManageStaff: true,
            },
        });
    }

    // 6. Upsert Workforce Members
    const sampleWorkforce = [
        { staffCode: 'STF-101', name: 'Basavaraj K.', phone: '+91 98801 11201', position: 'MILKING', responsibilities: 'Morning and evening milking parlor operations & udder hygiene', status: 'ACTIVE' },
        { staffCode: 'STF-102', name: 'Lakshmi Devi', phone: '+91 98801 11202', position: 'ANIMAL_CARE', responsibilities: 'Calf rearing, calving assistance, and daily health observation', status: 'ACTIVE' },
        { staffCode: 'STF-103', name: 'Manjunath S.', phone: '+91 98801 11203', position: 'FEEDING', responsibilities: 'Chaff cutting, silage mixing, and ration distribution', status: 'ACTIVE' },
        { staffCode: 'STF-104', name: 'Kavitha R.', phone: '+91 98801 11204', position: 'HYGIENE', responsibilities: 'Barn sanitization, waste drainage, and water trough cleaning', status: 'ACTIVE' },
        { staffCode: 'STF-105', name: 'Mahesh Gowda', phone: '+91 98801 11205', position: 'VET_ASSISTANT', responsibilities: 'Vaccination scheduling support and first-aid records', status: 'ON_LEAVE' },
        { staffCode: 'STF-106', name: 'Shankar N.', phone: '+91 98801 11206', position: 'MAINTENANCE', responsibilities: 'Milking machine upkeep, cooling tank & electrical checks', status: 'ACTIVE' },
    ];
    for (let i = 0; i < createdFarms.length; i++) {
        const farm = createdFarms[i];
        for (let j = 0; j < 3; j++) {
            const tmpl = sampleWorkforce[(i + j) % sampleWorkforce.length];
            const code = `F${farm.id}-${tmpl.staffCode}`;
            await prisma.workforceMember.upsert({
                where: { farmId_staffCode: { farmId: farm.id, staffCode: code } },
                update: {},
                create: {
                    farmId: farm.id,
                    staffCode: code,
                    name: tmpl.name,
                    phone: tmpl.phone,
                    position: tmpl.position,
                    responsibilities: tmpl.responsibilities,
                    joiningDate: new Date('2024-03-15'),
                    status: tmpl.status,
                },
            });
        }
    }

    // 7. Seed Sample Monitoring Photos if missing
    const monitoringCount = await prisma.farmMonitoringPhoto.count({
        where: { farmId: { in: createdFarms.map((f) => f.id) } },
    });
    if (monitoringCount === 0) {
        const samplePhotos = [
            {
                farmId: createdFarms[0].id,
                category: 'HYGIENE',
                title: 'Milking Parlor Morning Sanitization',
                notes: 'Morning milking parlor sanitization & floor wash verified',
                locationLabel: 'Milking Parlor Bay 1, Mysuru',
                latitude: 12.2958,
                longitude: 76.6394,
                accent: '#15803D',
            },
            {
                farmId: createdFarms[0].id,
                category: 'FEED_STORAGE',
                title: 'Dry Fodder & Concentrate Shed Inspection',
                notes: 'Dry fodder shed moisture check & concentrate sacks stacked on pallets',
                locationLabel: 'Feed Silo & Store Room',
                latitude: 12.2962,
                longitude: 76.6401,
                accent: '#0369A1',
            },
            {
                farmId: createdFarms[1].id,
                category: 'WATER_FACILITY',
                title: 'Cattle Drinking Trough Check',
                notes: 'Clean automatic drinking trough inspection completed',
                locationLabel: 'North Cattle Shed, Mandya',
                latitude: 12.5218,
                longitude: 76.8951,
                accent: '#B45309',
            },
        ];
        for (const p of samplePhotos) {
            await prisma.farmMonitoringPhoto.create({
                data: {
                    farmId: p.farmId,
                    uploadedById: demoFarmer.id,
                    category: p.category,
                    title: p.title,
                    notes: p.notes,
                    imageUrl: buildMonitoringSvgDataUrl(p.category.replace('_', ' '), p.title, p.accent),
                    locationLabel: p.locationLabel,
                    latitude: p.latitude,
                    longitude: p.longitude,
                    capturedAt: new Date(),
                },
            });
        }
    }

    console.log('--- Idempotent Seeding Completed Successfully! ---');
}

main()
    .catch((e) => {
    console.error('Seeding Error:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
