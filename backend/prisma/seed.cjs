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
const SYNTH_MARKER = '[SYNTH-SHOWCASE]';

function daysAgo(days) {
    const d = new Date();
    d.setHours(8, 30, 0, 0);
    d.setDate(d.getDate() - days);
    return d;
}

function daysFromNow(days) {
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return d;
}

function buildMonitoringSvgDataUrl(category, title, farmName, locationLabel, accent) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6F8F5"/>
      <stop offset="100%" stop-color="#E6EFE8"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#bg)"/>
  <rect x="24" y="24" width="592" height="312" rx="18" fill="#FFFFFF" stroke="#DDE5DE" stroke-width="2.5"/>
  <rect x="44" y="44" width="140" height="28" rx="14" fill="${accent}"/>
  <text x="114" y="63" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">${category}</text>
  <text x="44" y="106" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#17201A">${title}</text>
  <text x="44" y="134" font-family="Arial, sans-serif" font-size="15" fill="#4B5950">${farmName} • ${locationLabel}</text>
  <rect x="44" y="158" width="552" height="142" rx="12" fill="#F2F7F3" stroke="#D5E3D8" stroke-width="1.5"/>
  <circle cx="106" cy="229" r="34" fill="${accent}" opacity="0.16"/>
  <path d="M90 229 L102 241 L124 217" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="162" y="222" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#17201A">Geo-Tagged Visual Inspection Verified</text>
  <text x="162" y="248" font-family="Arial, sans-serif" font-size="14" fill="#647067">PashuMitra Field Monitoring Record</text>
</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

async function main() {
    console.log('--- Starting Comprehensive PashuMitra Presentation Seeding ---');

    // 1. Upsert Primary (@gmail.com) & Legacy (@example.com) Accounts
    const farmerPasswordHash = await bcryptjs_1.default.hash('Farmer@123', 10);
    const adminPasswordHash = await bcryptjs_1.default.hash('Admin@123', 10);
    const managerPasswordHash = await bcryptjs_1.default.hash('Manager@123', 10);

    const gmailFarmer = await prisma.user.upsert({
        where: { email: 'farmer@gmail.com' },
        update: {},
        create: {
            name: 'Suresh Gowda',
            email: 'farmer@gmail.com',
            passwordHash: farmerPasswordHash,
            phone: '+91 98450 43210',
            role: 'FARMER',
            isActive: true,
        },
    });

    const gmailAdmin = await prisma.user.upsert({
        where: { email: 'admin@gmail.com' },
        update: {},
        create: {
            name: 'Dr. Anand Kumar (Super Admin)',
            email: 'admin@gmail.com',
            passwordHash: adminPasswordHash,
            phone: '+91 91234 56789',
            role: 'SUPER_ADMIN',
            isActive: true,
        },
    });

    const gmailManager = await prisma.user.upsert({
        where: { email: 'manager@gmail.com' },
        update: {},
        create: {
            name: 'Ramesh Patil (Farm Manager)',
            email: 'manager@gmail.com',
            passwordHash: managerPasswordHash,
            phone: '+91 98450 11223',
            role: 'FARM_MANAGER',
            isActive: true,
        },
    });

    const legacyFarmer = await prisma.user.upsert({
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

    await prisma.user.upsert({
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

    const legacyManager = await prisma.user.upsert({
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

    console.log(`Accounts Ready: ${gmailFarmer.email}, ${gmailAdmin.email}, ${gmailManager.email}`);

    // 2. Ensure 5 Showcase Farms
    const farmConfigs = [
        { name: 'Green Valley Dairy Farm', code: 'GV', location: 'Near Mysuru Palace Road', district: 'Mysuru', state: 'Karnataka', pincode: '570001', totalArea: 15.5, milkPricePerLiter: 52, lat: 12.2958, lng: 76.6394 },
        { name: 'Cauvery River Cattle Farm', code: 'CR', location: 'Srirangapatna Bypass', district: 'Mandya', state: 'Karnataka', pincode: '571401', totalArea: 22.0, milkPricePerLiter: 50, lat: 12.5218, lng: 76.8951 },
        { name: 'Hassan Hilltop Dairy', code: 'HH', location: 'B.H. Road', district: 'Hassan', state: 'Karnataka', pincode: '573201', totalArea: 18.2, milkPricePerLiter: 54, lat: 13.0033, lng: 76.1004 },
        { name: 'Nandi View Livestock', code: 'NV', location: 'Devanahalli Highway', district: 'Bengaluru Rural', state: 'Karnataka', pincode: '562110', totalArea: 12.0, milkPricePerLiter: 51, lat: 13.2478, lng: 77.7115 },
        { name: 'Chamarajanagar Organic Farm', code: 'CO', location: 'Gundlupet Main Road', district: 'Chamarajanagar', state: 'Karnataka', pincode: '571313', totalArea: 30.0, milkPricePerLiter: 53, lat: 11.9261, lng: 76.9437 },
    ];

    const createdFarms = [];
    for (const cfg of farmConfigs) {
        const existing = await prisma.farm.findFirst({
            where: { name: cfg.name, userId: { in: [gmailFarmer.id, legacyFarmer.id] } },
        });
        let farmRecord;
        if (existing) {
            farmRecord = await prisma.farm.update({
                where: { id: existing.id },
                data: { userId: gmailFarmer.id, milkPricePerLiter: cfg.milkPricePerLiter },
            });
        }
        else {
            farmRecord = await prisma.farm.create({
                data: {
                    userId: gmailFarmer.id,
                    name: cfg.name,
                    location: cfg.location,
                    district: cfg.district,
                    state: cfg.state,
                    pincode: cfg.pincode,
                    totalArea: cfg.totalArea,
                    milkPricePerLiter: cfg.milkPricePerLiter,
                },
            });
        }
        createdFarms.push({ ...farmRecord, cfg });

        if (legacyFarmer.id !== gmailFarmer.id) {
            await prisma.farmAssignment.upsert({
                where: { userId_farmId: { userId: legacyFarmer.id, farmId: farmRecord.id } },
                update: { role: 'OWNER', canEditRecords: true, canManageStaff: true },
                create: { userId: legacyFarmer.id, farmId: farmRecord.id, role: 'OWNER', canEditRecords: true, canManageStaff: true },
            });
        }
    }

    for (const mgr of [gmailManager, legacyManager]) {
        for (const targetFarm of createdFarms.slice(0, 2)) {
            await prisma.farmAssignment.upsert({
                where: { userId_farmId: { userId: mgr.id, farmId: targetFarm.id } },
                update: {},
                create: { userId: mgr.id, farmId: targetFarm.id, role: 'FARM_MANAGER', canEditRecords: true, canManageStaff: true },
            });
        }
    }

    // 3. Optional CSV historical animals/sales if empty
    const datasetDir = path_1.default.join(__dirname, '../../dataset');
    function readCsv(filename) {
        const filePath = path_1.default.join(datasetDir, filename);
        if (!fs_1.default.existsSync(filePath)) return [];
        const content = fs_1.default.readFileSync(filePath, 'utf-8');
        return (0, sync_1.parse)(content, { columns: true, skip_empty_lines: true, trim: true });
    }

    const existingAnimalCount = await prisma.animal.count({
        where: { farmId: { in: createdFarms.map((f) => f.id) } },
    });
    if (existingAnimalCount === 0) {
        const animalsRows = readCsv('animals.csv');
        const animalIdMap = new Map();
        for (const row of animalsRows) {
            const csvId = parseInt(row.id, 10);
            const csvFarmIdx = parseInt(row.farmId, 10) - 1;
            const targetFarm = createdFarms[csvFarmIdx] || createdFarms[0];
            const existingTag = await prisma.animal.findUnique({
                where: { farmId_tagNumber: { farmId: targetFarm.id, tagNumber: row.tagNumber } },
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
                },
            });
            animalIdMap.set(csvId, animal.id);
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
                },
            });
        }
    }

    // 4. Upsert 4 Signature Lactating Animals per Farm + 30-Day Synthesized Datasets
    const breedTemplates = [
        { suffix: '101', names: ['Ganga', 'Yamuna', 'Narmada', 'Godavari', 'Tungabhadra'], species: 'COW', breed: 'Holstein Friesian', weight: 540, color: 'Black & White', price: 78000, morningBase: 13.0, eveningBase: 11.0 },
        { suffix: '102', names: ['Nandini', 'Kaveri', 'Sharavathi', 'Hemavathi', 'Kapila'], species: 'COW', breed: 'Jersey', weight: 425, color: 'Light Brown', price: 62000, morningBase: 9.2, eveningBase: 7.8 },
        { suffix: '103', names: ['Lakshmi', 'Bhavani', 'Chamundi', 'Malaprabha', 'Netravathi'], species: 'BUFFALO', breed: 'Murrah Buffalo', weight: 565, color: 'Jet Black', price: 86000, morningBase: 7.8, eveningBase: 6.7 },
        { suffix: '104', names: ['Radha', 'Gauri', 'Saraswati', 'Veda', 'Kalyani'], species: 'COW', breed: 'Gir', weight: 460, color: 'Reddish Brown', price: 68000, morningBase: 8.4, eveningBase: 7.1 },
    ];

    for (let fIdx = 0; fIdx < createdFarms.length; fIdx++) {
        const farm = createdFarms[fIdx];
        const code = farm.cfg.code;

        const showcaseAnimals = [];
        for (let bIdx = 0; bIdx < breedTemplates.length; bIdx++) {
            const bt = breedTemplates[bIdx];
            const tag = `${code}-${bt.suffix}`;
            const animal = await prisma.animal.upsert({
                where: { farmId_tagNumber: { farmId: farm.id, tagNumber: tag } },
                update: {},
                create: {
                    farmId: farm.id,
                    tagNumber: tag,
                    name: bt.names[fIdx],
                    species: bt.species,
                    breed: bt.breed,
                    gender: 'FEMALE',
                    dateOfBirth: daysAgo(1250 + bIdx * 120),
                    weight: bt.weight,
                    color: bt.color,
                    purchaseDate: daysAgo(720 + bIdx * 60),
                    purchasePrice: bt.price,
                    status: 'ACTIVE',
                },
            });
            showcaseAnimals.push({ ...animal, bt, bIdx });
        }

        const alreadySynthesized = await prisma.milkProduction.count({
            where: { animalId: showcaseAnimals[0].id, notes: { contains: SYNTH_MARKER } },
        });

        if (alreadySynthesized === 0) {
            for (let d = 29; d >= 0; d--) {
                const dt = daysAgo(d);
                for (const item of showcaseAnimals) {
                    let yieldMultiplier = 1 + Math.sin((d + item.bIdx) * 0.4) * 0.04;
                    if (fIdx === 0 && item.bIdx === 0 && d <= 6) yieldMultiplier = 0.64;
                    else if (fIdx === 2 && item.bIdx === 0 && d <= 6) yieldMultiplier = 0.72;
                    else if (fIdx === 1 && item.bIdx === 1 && d <= 4) yieldMultiplier = 0.80;

                    const morningLiters = Number((item.bt.morningBase * yieldMultiplier).toFixed(2));
                    const eveningLiters = Number((item.bt.eveningBase * yieldMultiplier).toFixed(2));
                    const totalLiters = Number((morningLiters + eveningLiters).toFixed(2));

                    await prisma.milkProduction.create({
                        data: {
                            animalId: item.id,
                            productionDate: dt,
                            morningLiters,
                            eveningLiters,
                            totalLiters,
                            quality: yieldMultiplier < 0.8 ? 'AVERAGE' : d % 3 === 0 ? 'EXCELLENT' : 'GOOD',
                            notes: `${SYNTH_MARKER} Daily ${item.bt.breed} parlor milking`,
                        },
                    });

                    const feedCycle = (d + item.bIdx) % 4;
                    const feedSpecs = [
                        { feedType: 'GREEN_FODDER', qty: 18, unitCost: 7.5 },
                        { feedType: feedCycle === 1 && d % 2 === 0 ? 'SILAGE' : 'DRY_FODDER', qty: 10, unitCost: 11.0 },
                        { feedType: 'CONCENTRATE', qty: 6.5, unitCost: 30.0 },
                        { feedType: 'MINERAL_MIX', qty: 1.5, unitCost: 95.0 },
                    ];
                    const spec = feedSpecs[feedCycle];
                    const costMultiplier = fIdx === 0 && d <= 6 ? 1.48 : 1.0;
                    const cost = Number((spec.qty * spec.unitCost * costMultiplier).toFixed(2));

                    await prisma.feedRecord.create({
                        data: {
                            animalId: item.id,
                            feedDate: dt,
                            feedType: spec.feedType,
                            quantityKg: spec.qty,
                            cost,
                            notes:
                                fIdx === 0 && d <= 6
                                    ? `${SYNTH_MARKER} Concentrate unit price & mineral supplement increase`
                                    : `${SYNTH_MARKER} Standard daily ration (${spec.qty} kg)`,
                        },
                    });
                }
            }

            const expenseEntries = [
                { days: 2, category: 'FEED', desc: `${SYNTH_MARKER} Maize silage & high-protein cattle feed pellets (Bank Transfer)`, amount: fIdx === 0 ? 18500 : 12800 },
                { days: 5, category: 'LABOUR', desc: `${SYNTH_MARKER} Dairy parlor & caretaker monthly wages (UPI/Bank)`, amount: 14500 },
                { days: 9, category: 'VETERINARY', desc: `${SYNTH_MARKER} Veterinary herd consultation & clinical visit (Cash)`, amount: fIdx === 0 || fIdx === 2 ? 4200 : 2600 },
                { days: 12, category: 'ELECTRICITY', desc: `${SYNTH_MARKER} Milk chilling tank & milking vacuum pump power bill (Online)`, amount: 3400 },
                { days: 16, category: 'WATER', desc: `${SYNTH_MARKER} Borewell pump & barn wash water maintenance (Cash)`, amount: 1800 },
                { days: 21, category: 'EQUIPMENT', desc: `${SYNTH_MARKER} Stainless milking cans, teat cups & liner replacement (UPI)`, amount: 4600 },
                { days: 35, category: 'FEED', desc: `${SYNTH_MARKER} Prior month dry fodder & mineral mixture stock (Bank Transfer)`, amount: 11900 },
                { days: 42, category: 'TRANSPORT', desc: `${SYNTH_MARKER} Milk collection van & fodder haulage charges (UPI)`, amount: 3100 },
            ];
            for (const exp of expenseEntries) {
                await prisma.expense.create({
                    data: { farmId: farm.id, expenseDate: daysAgo(exp.days), category: exp.category, description: exp.desc, amount: exp.amount },
                });
            }

            await prisma.healthRecord.createMany({
                data: [
                    {
                        animalId: showcaseAnimals[0].id,
                        recordDate: daysAgo(3),
                        condition: fIdx === 0 ? 'Mastitis' : fIdx === 2 ? 'Ketosis' : 'Mild Heat Stress',
                        symptoms: fIdx === 0 ? 'Swollen udder quarter, reduced milk yield' : 'Lower appetite and lethargy',
                        diagnosis: fIdx === 0 ? 'Subclinical Mastitis' : fIdx === 2 ? 'Early Lactation Ketosis' : 'Seasonal Thermal Stress',
                        treatment: fIdx === 0 ? 'Intramammary therapy & hot fomentation' : 'Oral propylene glycol & electrolyte drench',
                        medicine: fIdx === 0 ? 'Amoxicillin-Cloxacillin' : 'B-Complex + Dextrose',
                        veterinarian: 'Dr. Raghavendra Rao',
                        notes: `${SYNTH_MARKER} Follow-up monitoring scheduled`,
                    },
                    {
                        animalId: showcaseAnimals[1].id,
                        recordDate: daysAgo(11),
                        condition: 'Hoof Trimming Check',
                        symptoms: 'Preventive hoof inspection',
                        diagnosis: 'Healthy locomotion',
                        treatment: 'Routine footbath & copper sulfate dip',
                        medicine: 'Antiseptic Footbath',
                        veterinarian: 'Dr. Kavya Murthy',
                        notes: `${SYNTH_MARKER} Routine herd wellness`,
                    },
                ],
            });

            await prisma.vaccination.createMany({
                data: [
                    {
                        animalId: showcaseAnimals[0].id,
                        vaccineName: 'FMD Booster (Foot & Mouth)',
                        vaccinationDate: daysAgo(185),
                        nextDueDate: daysAgo(5 + fIdx),
                        veterinarian: 'Dr. Raghavendra Rao',
                        notes: `${SYNTH_MARKER} Overdue booster reminder`,
                    },
                    {
                        animalId: showcaseAnimals[1].id,
                        vaccineName: 'HS + BQ Combined Vaccine',
                        vaccinationDate: daysAgo(350),
                        nextDueDate: daysFromNow(8 + fIdx * 2),
                        veterinarian: 'Dr. Kavya Murthy',
                        notes: `${SYNTH_MARKER} Upcoming seasonal immunization`,
                    },
                    {
                        animalId: showcaseAnimals[2].id,
                        vaccineName: 'Brucellosis Check / Booster',
                        vaccinationDate: daysAgo(340),
                        nextDueDate: daysFromNow(18),
                        veterinarian: 'Dr. Raghavendra Rao',
                        notes: `${SYNTH_MARKER} Upcoming scheduled dose`,
                    },
                ],
            });

            await prisma.breedingRecord.createMany({
                data: [
                    {
                        animalId: showcaseAnimals[2].id,
                        breedingDate: daysAgo(235),
                        method: 'ARTIFICIAL_INSEMINATION',
                        bullBreed: 'Murrah Champion Sire',
                        pregnancyStatus: 'CONFIRMED',
                        expectedDeliveryDate: daysFromNow(35 + fIdx * 5),
                        offspringCount: 0,
                        notes: `${SYNTH_MARKER} Third-trimester dry-off nutrition active`,
                    },
                    {
                        animalId: showcaseAnimals[3].id,
                        breedingDate: daysAgo(18),
                        method: 'ARTIFICIAL_INSEMINATION',
                        bullBreed: 'Gir Elite Line',
                        pregnancyStatus: 'PENDING',
                        expectedDeliveryDate: daysFromNow(262),
                        offspringCount: 0,
                        notes: `${SYNTH_MARKER} Pregnancy confirmation scan pending`,
                    },
                ],
            });
        }

        // 5. Upsert 4-5 Karnataka Workforce Members per Farm
        const staffRoster = [
            { num: '001', name: ['Basavarajappa K.', 'Siddaramaiah M.', 'Puttegowda R.', 'Narayanaswamy V.', 'Mahadevappa S.'][fIdx], phone: `98450${fIdx + 1}1001`, position: 'MILKING', roleTitle: 'Senior Milker', resp: 'Morning & evening machine milking parlor operations and udder pre-dip hygiene', status: 'ACTIVE', joinDays: 620 },
            { num: '002', name: ['Mahesh Gowda', 'Dr. Vivek Patil', 'Shivaraj H.', 'Karthik Hegde', 'Nagesh Prasad'][fIdx], phone: `98450${fIdx + 1}1002`, position: 'VET_ASSISTANT', roleTitle: 'Veterinary Assistant', resp: 'First-aid care, vaccination schedule tracking, and temperature/health checks', status: 'ACTIVE', joinDays: 510 },
            { num: '003', name: ['Manjunath S.', 'Raju Nayak', 'Prakash B.', 'Venkatesh R.', 'Channabasava K.'][fIdx], phone: `98450${fIdx + 1}1003`, position: 'FEEDING', roleTitle: 'Feed & Ration Supervisor', resp: 'Silage preparation, chaff cutting, concentrate mixing, and ration weighing', status: 'ACTIVE', joinDays: 430 },
            { num: '004', name: ['Lakshmi Devi', 'Kavitha Bai', 'Roopa Gowda', 'Annapurna M.', 'Sudha Rani'][fIdx], phone: `98450${fIdx + 1}1004`, position: 'ANIMAL_CARE', roleTitle: 'Herd Caretaker', resp: 'Calf colostrum feeding, dry-cow monitoring, and heat/estrus observation', status: fIdx % 2 === 1 ? 'ON_LEAVE' : 'ACTIVE', joinDays: 320 },
            ...(fIdx % 2 === 0
                ? [{ num: '005', name: ['Shankar N.', 'Girish T.', 'Mallikarjun P.', 'Raghu K.', 'Bheemanna D.'][fIdx], phone: `98450${fIdx + 1}1005`, position: 'HYGIENE', roleTitle: 'Shed Hygiene Operator', resp: 'Barn floor sanitization, drainage flushing, and clean water trough maintenance', status: 'ACTIVE', joinDays: 240 }]
                : []),
        ];

        for (const s of staffRoster) {
            const staffCode = `${code}-${s.num}`;
            await prisma.workforceMember.upsert({
                where: { farmId_staffCode: { farmId: farm.id, staffCode } },
                update: { name: s.name, phone: `+91 ${s.phone}`, position: s.position, responsibilities: `${s.roleTitle} — ${s.resp}`, status: s.status },
                create: { farmId: farm.id, staffCode, name: s.name, phone: `+91 ${s.phone}`, position: s.position, responsibilities: `${s.roleTitle} — ${s.resp}`, joiningDate: daysAgo(s.joinDays), status: s.status },
            });
        }

        // 6. Seed 3-4 Geo-Tagged Monitoring Photos per Farm
        const existingSynthPhotos = await prisma.farmMonitoringPhoto.count({
            where: { farmId: farm.id, notes: { contains: SYNTH_MARKER } },
        });

        if (existingSynthPhotos === 0) {
            const allCategories = [
                { category: 'HYGIENE', title: 'Milking Parlor Sanitization Check', loc: 'Parlor Bay 1', accent: '#15803D', note: 'Disinfection & stainless pipeline rinse verified.' },
                { category: 'CLEANING', title: 'Main Cattle Shed Alley Wash', loc: 'Shed Row A', accent: '#0D9488', note: 'High-pressure manure flush & dry bedding spread complete.' },
                { category: 'FEED_STORAGE', title: 'Silage & Concentrate Moisture Audit', loc: 'Dry Fodder Store', accent: '#0369A1', note: 'Concentrate sacks elevated on wooden pallets; zero dampness.' },
                { category: 'WATER_FACILITY', title: 'Clean Drinking Trough Inspection', loc: 'North Paddock', accent: '#B45309', note: 'Auto-float water troughs scrubbed and refilled.' },
                { category: 'ANIMAL_AREA', title: 'Ventilation & Calf Pen Check', loc: 'Calf Nursery', accent: '#7C3AED', note: 'Cross-ventilation fans running; dry straw bedding fresh.' },
                { category: 'MAINTENANCE', title: 'Bulk Milk Cooler & Vacuum Pump Check', loc: 'Chilling Room', accent: '#DC2626', note: 'Cooling tank holding 3.8°C; vacuum gauge calibrated.' },
            ];
            const photoCount = fIdx === 0 || fIdx === 1 || fIdx === 4 ? 4 : 3;
            for (let p = 0; p < photoCount; p++) {
                const cat = allCategories[(fIdx * 2 + p) % allCategories.length];
                await prisma.farmMonitoringPhoto.create({
                    data: {
                        farmId: farm.id,
                        uploadedById: gmailFarmer.id,
                        category: cat.category,
                        title: `${cat.title} (${code})`,
                        notes: `${SYNTH_MARKER} ${cat.note}`,
                        imageUrl: buildMonitoringSvgDataUrl(cat.category, cat.title, farm.name, cat.loc, cat.accent),
                        latitude: Number((farm.cfg.lat + p * 0.0012).toFixed(4)),
                        longitude: Number((farm.cfg.lng + p * 0.0014).toFixed(4)),
                        accuracyMeters: 8.5,
                        locationLabel: `${cat.loc}, ${farm.cfg.district}`,
                        capturedAt: daysAgo(p),
                    },
                });
            }
        }
    }

    console.log('\n=== Seeded Record Summary Per Farm ===');
    for (const farm of createdFarms) {
        const [animals, milk, feed, expenses, health, vacc, breeding, workforce, photos] = await Promise.all([
            prisma.animal.count({ where: { farmId: farm.id } }),
            prisma.milkProduction.count({ where: { animal: { farmId: farm.id } } }),
            prisma.feedRecord.count({ where: { animal: { farmId: farm.id } } }),
            prisma.expense.count({ where: { farmId: farm.id } }),
            prisma.healthRecord.count({ where: { animal: { farmId: farm.id } } }),
            prisma.vaccination.count({ where: { animal: { farmId: farm.id } } }),
            prisma.breedingRecord.count({ where: { animal: { farmId: farm.id } } }),
            prisma.workforceMember.count({ where: { farmId: farm.id } }),
            prisma.farmMonitoringPhoto.count({ where: { farmId: farm.id } }),
        ]);
        console.log(`${farm.name} (₹${farm.milkPricePerLiter}/L): Animals=${animals}, Milk=${milk}, Feed=${feed}, Expenses=${expenses}, Health=${health}, Vaccinations=${vacc}, Breeding=${breeding}, Workforce=${workforce}, Photos=${photos}`);
    }

    console.log('--- Comprehensive Presentation Seeding Completed Successfully! ---');
}

main()
    .catch((e) => {
    console.error('Seed Error:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
