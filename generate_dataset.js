const fs = require('fs');
const path = require('path');

const datasetDir = path.join(__dirname, 'dataset');
if (!fs.existsSync(datasetDir)) {
  fs.mkdirSync(datasetDir, { recursive: true });
}

// Data generators & realistic seeds
const locations = [
  { name: 'Green Valley Dairy Farm', district: 'Mysuru', state: 'Karnataka', pincode: '570001', area: 15.5 },
  { name: 'Cauvery River Cattle Farm', district: 'Mandya', state: 'Karnataka', pincode: '571401', area: 22.0 },
  { name: 'Hassan Hilltop Dairy', district: 'Hassan', state: 'Karnataka', pincode: '573201', area: 18.2 },
  { name: 'Nandi View Livestock', district: 'Bengaluru Rural', state: 'Karnataka', pincode: '562110', area: 12.0 },
  { name: 'Chamarajanagar Organic Farm', district: 'Chamarajanagar', state: 'Karnataka', pincode: '571313', area: 30.0 }
];

const breedsCow = ['Holstein Friesian', 'Jersey', 'Gir', 'Sahiwal', 'Red Sindhi'];
const breedsBuffalo = ['Murrah', 'Surti'];
const colors = ['Black and White', 'Brown', 'Reddish Brown', 'Dark Grey', 'Black', 'White'];
const vets = ['Dr. K. S. Rao', 'Dr. Anand Kumar', 'Dr. Sunita Sharma', 'Dr. Venkatesh Murthy', 'Dr. Meena Patil'];
const buyers = ['Karnatka Milk Federation (KMF)', 'Sri Lakshmi Dairy', 'Venkateshwara Agro', 'Venkataiah Farmers Co-op', 'Annapurna Livestock Trading'];

// Helper random functions with deterministic seed or seeded pseudo-random
let seed = 42;
function random() {
  let x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}
function randomInt(min, max) {
  return Math.floor(random() * (max - min + 1)) + min;
}
function randomChoice(arr) {
  return arr[Math.floor(random() * arr.length)];
}
function formatDate(date) {
  return date.toISOString().split('T')[0];
}

// Create Animals (100)
// ID range: A001 to A100
// Tag numbers: TAG-1001 to TAG-1100
const animals = [];
const startDate = new Date('2022-01-01').getTime();
const endDate = new Date('2025-12-31').getTime();

for (let i = 1; i <= 100; i++) {
  const isCow = random() > 0.3; // 70% cows, 30% buffaloes
  const species = isCow ? 'COW' : 'BUFFALO';
  const breed = isCow ? randomChoice(breedsCow) : randomChoice(breedsBuffalo);
  // 85% females (milk production), 15% males
  const gender = random() > 0.15 ? 'FEMALE' : 'MALE';
  const farmIndex = randomInt(0, locations.length - 1);
  const farmId = farmIndex + 1; // 1 to 5
  const tagNumber = `TAG-${1000 + i}`;
  const name = isCow ? `Cow_${i}` : `Buff_${i}`;
  
  // DOB between 2018 and 2023
  const dobMs = new Date('2018-01-01').getTime() + random() * (new Date('2023-06-01').getTime() - new Date('2018-01-01').getTime());
  const dob = new Date(dobMs);
  const purchaseMs = dobMs + 1000 * 60 * 60 * 24 * randomInt(180, 500);
  const purchaseDate = new Date(purchaseMs);
  const weight = isCow ? randomInt(350, 600) : randomInt(450, 750);
  const purchasePrice = randomInt(45000, 95000);
  
  // Status: default ACTIVE, 5 sold later
  let status = 'ACTIVE';
  if (i > 95) {
    status = 'SOLD';
  } else if (i === 95) {
    status = 'DECEASED';
  }

  animals.push({
    id: i,
    farmId,
    tagNumber,
    name,
    species,
    breed,
    gender,
    dateOfBirth: formatDate(dob),
    weight,
    color: randomChoice(colors),
    purchaseDate: formatDate(purchaseDate),
    purchasePrice,
    status
  });
}

// Generate Animals CSV
let animalsCsv = 'id,farmId,tagNumber,name,species,breed,gender,dateOfBirth,weight,color,purchaseDate,purchasePrice,status\n';
animals.forEach(a => {
  animalsCsv += `${a.id},${a.farmId},${a.tagNumber},${a.name},${a.species},${a.breed},${a.gender},${a.dateOfBirth},${a.weight},${a.color},${a.purchaseDate},${a.purchasePrice},${a.status}\n`;
});
fs.writeFileSync(path.join(datasetDir, 'animals.csv'), animalsCsv);

// 2. Vaccinations (300)
const vaccines = ['FMD (Foot & Mouth)', 'HS (Hemorrhagic Septicemia)', 'BQ (Black Quarter)', 'Brucellosis', 'Rabies', 'Anthrax'];
const vaccinations = [];
let vacId = 1;
for (let i = 0; i < 300; i++) {
  const animal = randomChoice(animals);
  const vDateMs = new Date('2024-01-01').getTime() + random() * (new Date('2026-08-01').getTime() - new Date('2024-01-01').getTime());
  const vDate = new Date(vDateMs);
  const nextMs = vDateMs + 1000 * 60 * 60 * 24 * randomInt(150, 365);
  const nextDueDate = new Date(nextMs);
  const vaccineName = randomChoice(vaccines);

  vaccinations.push({
    id: vacId++,
    animalId: animal.id,
    vaccineName,
    vaccinationDate: formatDate(vDate),
    nextDueDate: formatDate(nextDueDate),
    veterinarian: randomChoice(vets),
    notes: `Routine vaccination for ${vaccineName}`
  });
}

let vacCsv = 'id,animalId,vaccineName,vaccinationDate,nextDueDate,veterinarian,notes\n';
vaccinations.forEach(v => {
  vacCsv += `${v.id},${v.animalId},${v.vaccineName},${v.vaccinationDate},${v.nextDueDate},"${v.veterinarian}","${v.notes}"\n`;
});
fs.writeFileSync(path.join(datasetDir, 'vaccinations.csv'), vacCsv);

// 3. Health Records (250)
const conditions = ['Mastitis', 'Bloat', 'Foot Rot', 'Fever', 'Digestive Disorder', 'Calving Complication', 'Skin Infection', 'Deworming Need'];
const symptomsList = ['Reduced milk output, swollen udder', 'Abdominal distension, restlessness', 'Lameness, swelling near hoof', 'High temperature, loss of appetite', 'Dullness, loose stool', 'Lethargy'];
const healthRecords = [];
let hId = 1;
for (let i = 0; i < 250; i++) {
  const animal = randomChoice(animals);
  const hDateMs = new Date('2024-01-01').getTime() + random() * (new Date('2026-08-01').getTime() - new Date('2024-01-01').getTime());
  const condition = randomChoice(conditions);
  const symptoms = randomChoice(symptomsList);

  healthRecords.push({
    id: hId++,
    animalId: animal.id,
    recordDate: formatDate(new Date(hDateMs)),
    condition,
    symptoms,
    diagnosis: `Confirmed ${condition} after clinical exam`,
    treatment: `Administered antibiotics and anti-inflammatory treatment`,
    medicine: `Amoxicillin / Meloxicam injection`,
    veterinarian: randomChoice(vets),
    notes: `Monitored for 3 days post-treatment`
  });
}

let healthCsv = 'id,animalId,recordDate,condition,symptoms,diagnosis,treatment,medicine,veterinarian,notes\n';
healthRecords.forEach(h => {
  healthCsv += `${h.id},${h.animalId},${h.recordDate},"${h.condition}","${h.symptoms}","${h.diagnosis}","${h.treatment}","${h.medicine}","${h.veterinarian}","${h.notes}"\n`;
});
fs.writeFileSync(path.join(datasetDir, 'health_records.csv'), healthCsv);

// 4. Feed Records (1000)
const feedTypes = ['GREEN_FODDER', 'DRY_FODDER', 'CONCENTRATE', 'MINERAL_MIX', 'SILAGE', 'OTHER'];
const feedRecords = [];
let fId = 1;
for (let i = 0; i < 1000; i++) {
  const animal = randomChoice(animals);
  const feedType = randomChoice(feedTypes);
  const fDateMs = new Date('2025-01-01').getTime() + random() * (new Date('2026-08-10').getTime() - new Date('2025-01-01').getTime());
  const quantityKg = parseFloat((random() * 15 + 5).toFixed(2));
  const cost = parseFloat((quantityKg * randomInt(12, 35)).toFixed(2));

  feedRecords.push({
    id: fId++,
    animalId: animal.id,
    feedDate: formatDate(new Date(fDateMs)),
    feedType,
    quantityKg,
    cost,
    notes: `Daily ration feed - ${feedType}`
  });
}

let feedCsv = 'id,animalId,feedDate,feedType,quantityKg,cost,notes\n';
feedRecords.forEach(f => {
  feedCsv += `${f.id},${f.animalId},${f.feedDate},${f.feedType},${f.quantityKg},${f.cost},"${f.notes}"\n`;
});
fs.writeFileSync(path.join(datasetDir, 'feed_records.csv'), feedCsv);

// 5. Milk Production (1500)
// Primarily female active cows/buffaloes
const femaleAnimals = animals.filter(a => a.gender === 'FEMALE');
const milkRecords = [];
let mId = 1;
for (let i = 0; i < 1500; i++) {
  const animal = randomChoice(femaleAnimals);
  const mDateMs = new Date('2025-01-01').getTime() + random() * (new Date('2026-08-12').getTime() - new Date('2025-01-01').getTime());
  const morningLiters = parseFloat((random() * 8 + 4).toFixed(2));
  const eveningLiters = parseFloat((random() * 7 + 3).toFixed(2));
  const totalLiters = parseFloat((morningLiters + eveningLiters).toFixed(2));
  const quality = randomChoice(['EXCELLENT', 'GOOD', 'GOOD', 'AVERAGE']);

  milkRecords.push({
    id: mId++,
    animalId: animal.id,
    productionDate: formatDate(new Date(mDateMs)),
    morningLiters,
    eveningLiters,
    totalLiters,
    quality,
    notes: `Standard milking session`
  });
}

let milkCsv = 'id,animalId,productionDate,morningLiters,eveningLiters,totalLiters,quality,notes\n';
milkRecords.forEach(m => {
  milkCsv += `${m.id},${m.animalId},${m.productionDate},${m.morningLiters},${m.eveningLiters},${m.totalLiters},${m.quality},"${m.notes}"\n`;
});
fs.writeFileSync(path.join(datasetDir, 'milk_production.csv'), milkCsv);

// 6. Breeding Records (150)
const breedingRecords = [];
let bId = 1;
const statuses = ['NOT_PREGNANT', 'PENDING', 'CONFIRMED', 'DELIVERED'];
for (let i = 0; i < 150; i++) {
  const animal = randomChoice(femaleAnimals);
  const bDateMs = new Date('2024-06-01').getTime() + random() * (new Date('2026-05-01').getTime() - new Date('2024-06-01').getTime());
  const bDate = new Date(bDateMs);
  const expectedMs = bDateMs + 1000 * 60 * 60 * 24 * 280; // ~280 days gestation
  const expectedDeliveryDate = new Date(expectedMs);
  const status = randomChoice(statuses);
  const method = random() > 0.2 ? 'ARTIFICIAL_INSEMINATION' : 'NATURAL';
  const bullBreed = animal.species === 'COW' ? randomChoice(breedsCow) : randomChoice(breedsBuffalo);
  
  let actualDeliveryDate = '';
  let offspringCount = 0;
  if (status === 'DELIVERED') {
    actualDeliveryDate = formatDate(new Date(expectedMs + 1000 * 60 * 60 * 24 * randomInt(-5, 5)));
    offspringCount = 1;
  }

  breedingRecords.push({
    id: bId++,
    animalId: animal.id,
    breedingDate: formatDate(bDate),
    method,
    bullBreed,
    pregnancyStatus: status,
    expectedDeliveryDate: formatDate(expectedDeliveryDate),
    actualDeliveryDate,
    offspringCount,
    notes: `Breeding record via ${method}`
  });
}

let breedCsv = 'id,animalId,breedingDate,method,bullBreed,pregnancyStatus,expectedDeliveryDate,actualDeliveryDate,offspringCount,notes\n';
breedingRecords.forEach(b => {
  breedCsv += `${b.id},${b.animalId},${b.breedingDate},${b.method},${b.bullBreed},${b.pregnancyStatus},${b.expectedDeliveryDate},${b.actualDeliveryDate},${b.offspringCount},"${b.notes}"\n`;
});
fs.writeFileSync(path.join(datasetDir, 'breeding_records.csv'), breedCsv);

// 7. Expenses (500)
const categories = ['FEED', 'MEDICINE', 'VACCINATION', 'LABOUR', 'ELECTRICITY', 'WATER', 'EQUIPMENT', 'VETERINARY', 'TRANSPORT', 'OTHER'];
const expenses = [];
let eId = 1;
for (let i = 0; i < 500; i++) {
  const farmId = randomInt(1, locations.length);
  const eDateMs = new Date('2024-01-01').getTime() + random() * (new Date('2026-08-10').getTime() - new Date('2024-01-01').getTime());
  const category = randomChoice(categories);
  const amount = parseFloat((randomInt(1500, 45000)).toFixed(2));

  expenses.push({
    id: eId++,
    farmId,
    expenseDate: formatDate(new Date(eDateMs)),
    category,
    description: `Farm expense for ${category.toLowerCase()}`,
    amount
  });
}

let expCsv = 'id,farmId,expenseDate,category,description,amount\n';
expenses.forEach(e => {
  expCsv += `${e.id},${e.farmId},${e.expenseDate},${e.category},"${e.description}",${e.amount}\n`;
});
fs.writeFileSync(path.join(datasetDir, 'expenses.csv'), expCsv);

// 8. Animal Sales (50)
const soldAnimals = animals.filter(a => a.status === 'SOLD');
// Fill remaining up to 50 sales
const sales = [];
let sId = 1;
for (let i = 0; i < 50; i++) {
  let animal;
  if (i < soldAnimals.length) {
    animal = soldAnimals[i];
  } else {
    animal = animals[i]; // Reference animals
  }
  const sDateMs = new Date('2024-06-01').getTime() + random() * (new Date('2026-08-01').getTime() - new Date('2024-06-01').getTime());
  const salePrice = randomInt(50000, 110000);

  sales.push({
    id: sId++,
    animalId: animal.id,
    saleDate: formatDate(new Date(sDateMs)),
    buyerName: randomChoice(buyers),
    salePrice,
    reason: `Herd size management & commercial sale`,
    notes: `Full payment received via bank transfer`
  });
}

let salesCsv = 'id,animalId,saleDate,buyerName,salePrice,reason,notes\n';
sales.forEach(s => {
  salesCsv += `${s.id},${s.animalId},${s.saleDate},"${s.buyerName}",${s.salePrice},"${s.reason}","${s.notes}"\n`;
});
fs.writeFileSync(path.join(datasetDir, 'animal_sales.csv'), salesCsv);

console.log('Dataset generated successfully in dataset/ directory!');
