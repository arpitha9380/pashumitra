import { PrismaClient } from '@prisma/client';
import { PrismaClient as SQLitePrismaClient } from './client-sqlite/index.js';
import dotenv from 'dotenv';

dotenv.config();

const sqlite = new SQLitePrismaClient({
  datasources: {
    db: {
      url: 'file:./dev.db',
    },
  },
});

const pg = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

async function main() {
  console.log('🚀 Starting SQLite to PostgreSQL database migration...');

  if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith('postgresql')) {
    console.error('❌ Error: DATABASE_URL environment variable must be set to a valid PostgreSQL connection string.');
    process.exit(1);
  }

  try {
    // Verify connections
    await sqlite.$connect();
    console.log('✅ Connected to SQLite database.');
    await pg.$connect();
    console.log('✅ Connected to PostgreSQL database.');
  } catch (error) {
    console.error('❌ Error connecting to database:', error);
    process.exit(1);
  }

  // Define models in order of insertion (dependencies first)
  const models = [
    { name: 'user', display: 'Users' },
    { name: 'farm', display: 'Farms' },
    { name: 'animal', display: 'Animals' },
    { name: 'healthRecord', display: 'Health Records' },
    { name: 'vaccination', display: 'Vaccinations' },
    { name: 'feedRecord', display: 'Feed Records' },
    { name: 'milkProduction', display: 'Milk Productions' },
    { name: 'breedingRecord', display: 'Breeding Records' },
    { name: 'expense', display: 'Expenses' },
    { name: 'animalSale', display: 'Animal Sales' },
    { name: 'notification', display: 'Notifications' },
    { name: 'aIRecommendation', display: 'AI Recommendations' },
    { name: 'aIAnomaly', display: 'AI Anomalies' },
    { name: 'aIConversation', display: 'AI Conversations' },
    { name: 'aIConversationMessage', display: 'AI Conversation Messages' },
    { name: 'aIBriefing', display: 'AI Briefings' }
  ];

  // Disable constraints/triggers or delete existing data in PG to start fresh
  console.log('🧹 Clearing existing data in PostgreSQL in reverse dependency order...');
  const reverseModels = [...models].reverse();
  for (const m of reverseModels) {
    try {
      console.log(`Clearing ${m.display}...`);
      await pg[m.name].deleteMany({});
    } catch (clearErr) {
      console.warn(`⚠️ Warning: could not clear ${m.display}:`, clearErr.message);
    }
  }
  console.log('✅ PostgreSQL database cleared.');

  // Copy data model-by-model
  for (const m of models) {
    console.log(`📦 Migrating ${m.display}...`);
    const records = await sqlite[m.name].findMany({});
    console.log(`Found ${records.length} records in SQLite.`);

    if (records.length === 0) continue;

    try {
      const result = await pg[m.name].createMany({
        data: records,
        skipDuplicates: true,
      });
      console.log(`✅ Successfully migrated ${result.count} records for ${m.display}.`);
    } catch (err) {
      console.warn(`⚠️ Warning: createMany failed or skipped for ${m.display}, attempting individual inserts:`, err.message);
      let count = 0;
      for (const rec of records) {
        try {
          await pg[m.name].create({ data: rec });
          count++;
        } catch (singleErr) {
          console.error(`❌ Failed to insert single record for ${m.display} (ID: ${rec.id || 'N/A'}):`, singleErr.message);
        }
      }
      console.log(`✅ Migrated ${count}/${records.length} records individually for ${m.display}.`);
    }
  }

  // Reset auto-increment sequences in PostgreSQL for each table so future inserts don't collide
  console.log('🔄 Resetting PostgreSQL primary key sequences...');
  const tablesWithSerial = [
    { table: 'User', sequence: 'User_id_seq' },
    { table: 'Farm', sequence: 'Farm_id_seq' },
    { table: 'Animal', sequence: 'Animal_id_seq' },
    { table: 'HealthRecord', sequence: 'HealthRecord_id_seq' },
    { table: 'Vaccination', sequence: 'Vaccination_id_seq' },
    { table: 'FeedRecord', sequence: 'FeedRecord_id_seq' },
    { table: 'MilkProduction', sequence: 'MilkProduction_id_seq' },
    { table: 'BreedingRecord', sequence: 'BreedingRecord_id_seq' },
    { table: 'Expense', sequence: 'Expense_id_seq' },
    { table: 'AnimalSale', sequence: 'AnimalSale_id_seq' },
    { table: 'Notification', sequence: 'Notification_id_seq' },
    { table: 'AIRecommendation', sequence: 'AIRecommendation_id_seq' },
    { table: 'AIAnomaly', sequence: 'AIAnomaly_id_seq' },
    { table: 'AIConversation', sequence: 'AIConversation_id_seq' },
    { table: 'AIConversationMessage', sequence: 'AIConversationMessage_id_seq' },
    { table: 'AIBriefing', sequence: 'AIBriefing_id_seq' }
  ];

  for (const ts of tablesWithSerial) {
    try {
      const maxRecord = await pg[ts.table.charAt(0).toLowerCase() + ts.table.slice(1)].findFirst({
        orderBy: { id: 'desc' },
      });
      if (maxRecord) {
        const nextId = maxRecord.id + 1;
        await pg.$executeRawUnsafe(`ALTER SEQUENCE "${ts.sequence}" RESTART WITH ${nextId};`);
        console.log(`Sequence reset for "${ts.table}": next ID will be ${nextId}`);
      }
    } catch (seqErr) {
      console.warn(`⚠️ Could not reset sequence for table ${ts.table}:`, seqErr.message);
    }
  }

  console.log('🎉 Database migration complete!');
}

main()
  .catch((e) => {
    console.error('❌ Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await sqlite.$disconnect();
    await pg.$disconnect();
  });
