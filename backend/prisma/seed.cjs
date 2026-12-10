"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const sync_1 = require("csv-parse/sync");

const prisma = new client_1.PrismaClient();

async function main() {
    console.log('--- Starting SQLite Database CSV Seeding ---');

    // 1. Create Demo Users
    const farmerPasswordHash = await bcryptjs_1.default.hash('Farmer@123', 10);
    const adminPasswordHash = await bcryptjs_1.default.hash('Admin@123', 10);

    const demoFarmer = await prisma.user.upsert({
        where: { email: 'farmer@example.com' },
        update: {},
        create: {
            name: 'Suresh Gowda',
            email: 'farmer@example.com',
            passwordHash: farmerPasswordHash,
            phone: '+91 98765 43210',
            role: 'FARMER',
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
        },
    });

    const managerPasswordHash = await bcryptjs_1.default.hash('Manager@123', 10);
    const demoManager = await prisma.user.upsert({
        where: { email: 'manager@example.com' },
        update: {},
        create: {
            name: 'Ramesh Patil (Farm Manager)',
            email: 'manager@example.com',
            passwordHash: managerPasswordHash,
            phone: '+91 98450 11223',
            role: 'FARM_MANAGER',
        },
    });

    console.log(`Created Users: ${demoFarmer.email}, ${demoAdmin.email}, ${demoManager.email}`);

    // 2. Create Demo Farms for demoFarmer
    const farmData = [
        { name: 'Green Valley Dairy Farm', location: 'Near Mysuru Palace Road', district: 'Mysuru', state: 'Karnataka', pincode: '570001', totalArea: 15.5 },
        { name: 'Cauvery River Cattle Farm', location: 'Srirangapatna Bypass', district: 'Mandya', state: 'Karnataka', pincode: '571401', totalArea: 22.0 },
        { name: 'Hassan Hilltop Dairy', location: 'B.H. Road', district: 'Hassan', state: 'Karnataka', pincode: '573201', totalArea: 18.2 },
        { name: 'Nandi View Livestock', location: 'Devanahalli Highway', district: 'Bengaluru Rural', state: 'Karnataka', pincode: '562110', totalArea: 12.0 },
        { name: 'Chamarajanagar Organic Farm', location: 'Gundlupet Main Road', district: 'Chamarajanagar', state: 'Karnataka', pincode: '571313', totalArea: 30.0 }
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
    console.log(`Created ${createdFarms.length} Farms.`);

    const datasetDir = path_1.default.join(__dirname, '../../dataset');

    // Helper function to read CSV
    function readCsv(filename) {
        const filePath = path_1.default.join(datasetDir, filename);
        if (!fs_1.default.existsSync(filePath)) {
            console.warn(`File missing: ${filePath}`);
            return [];
        }
        const content = fs_1.default.readFileSync(filePath, 'utf-8');
        return (0, sync_1.parse)(content, { columns: true, skip_empty_lines: true, trim: true });
    }

    // 3. Import Animals
    const animalsRows = readCsv('animals.csv');
    console.log(`Importing ${animalsRows.length} animals...`);
    const animalIdMap = new Map(); // csvId -> DB id
    for (const row of animalsRows) {
        const csvId = parseInt(row.id, 10);
        const csvFarmIdx = parseInt(row.farmId, 10) - 1;
        const targetFarm = createdFarms[csvFarmIdx] || createdFarms[0];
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
    console.log(`Imported ${animalIdMap.size} Animals.`);

    // 4. Import Vaccinations
    const vaccinationRows = readCsv('vaccinations.csv');
    console.log(`Importing ${vaccinationRows.length} vaccinations...`);
    for (const row of vaccinationRows) {
        const csvAnimalId = parseInt(row.animalId, 10);
        const dbAnimalId = animalIdMap.get(csvAnimalId);
        if (!dbAnimalId)
            continue;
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

    // 5. Import Health Records
    const healthRows = readCsv('health_records.csv');
    console.log(`Importing ${healthRows.length} health records...`);
    for (const row of healthRows) {
        const csvAnimalId = parseInt(row.animalId, 10);
        const dbAnimalId = animalIdMap.get(csvAnimalId);
        if (!dbAnimalId)
            continue;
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

    // 6. Import Feed Records
    const feedRows = readCsv('feed_records.csv');
    console.log(`Importing ${feedRows.length} feed records...`);
    for (const row of feedRows) {
        const csvAnimalId = parseInt(row.animalId, 10);
        const dbAnimalId = animalIdMap.get(csvAnimalId);
        if (!dbAnimalId)
            continue;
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

    // 7. Import Milk Records
    const milkRows = readCsv('milk_production.csv');
    console.log(`Importing ${milkRows.length} milk production records...`);
    for (const row of milkRows) {
        const csvAnimalId = parseInt(row.animalId, 10);
        const dbAnimalId = animalIdMap.get(csvAnimalId);
        if (!dbAnimalId)
            continue;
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

    // 8. Import Breeding Records
    const breedingRows = readCsv('breeding_records.csv');
    console.log(`Importing ${breedingRows.length} breeding records...`);
    for (const row of breedingRows) {
        const csvAnimalId = parseInt(row.animalId, 10);
        const dbAnimalId = animalIdMap.get(csvAnimalId);
        if (!dbAnimalId)
            continue;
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

    // 9. Import Expenses
    const expenseRows = readCsv('expenses.csv');
    console.log(`Importing ${expenseRows.length} expenses...`);
    for (const row of expenseRows) {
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

    // 10. Import Animal Sales
    const salesRows = readCsv('animal_sales.csv');
    console.log(`Importing ${salesRows.length} sales records...`);
    for (const row of salesRows) {
        const csvAnimalId = parseInt(row.animalId, 10);
        const dbAnimalId = animalIdMap.get(csvAnimalId);
        if (!dbAnimalId)
            continue;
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

    // 11. Seed Farm Assignments for demoManager (Farm 1 & Farm 2)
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

    // 12. Seed Workforce Members (Farm staff records, not login accounts)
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

    console.log('--- SQLite Database Seeding Completed Successfully! ---');
}

main()
    .catch((e) => {
    console.error('Seeding Error:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
