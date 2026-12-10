import { PrismaClient } from '@prisma/client';
import { createRequire } from 'module';

const createPrismaClient = (): PrismaClient => {
  const dbUrl = process.env.DATABASE_URL || '';
  if (dbUrl.startsWith('file:')) {
    const require = createRequire(import.meta.url);
    const { PrismaClient: SqlitePrismaClient } = require('../../prisma/client-sqlite/index.js');
    return new SqlitePrismaClient({
      datasources: { db: { url: dbUrl } },
    }) as PrismaClient;
  }
  return new PrismaClient();
};

export const prisma = createPrismaClient();
