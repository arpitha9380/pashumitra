import { PrismaClient } from '@prisma/client';
import { Role } from '../src/utils/enums.js';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

async function main() {
  console.log('--- Initializing Fresh Database ---');

  const farmerPasswordHash = await bcrypt.hash('Farmer@123', 10);
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);

  const farmer = await prisma.user.upsert({
    where: { email: 'farmer@example.com' },
    update: {},
    create: {
      name: 'Farmer User',
      email: 'farmer@example.com',
      passwordHash: farmerPasswordHash,
      phone: '',
      role: Role.FARMER,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: adminPasswordHash,
      phone: '',
      role: Role.ADMIN,
    },
  });

  console.log(`✅ Created accounts: ${farmer.email}, ${admin.email}`);
  console.log('--- Database is ready. No sample data loaded. ---');
}

main()
  .catch((e) => {
    console.error('Seed Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
