import { PrismaClient } from '@prisma/client';
import { appState } from './state.js';

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.__prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__prisma = prisma;
}

let connectPromise = null;

/**
 * Ensure Prisma is connected, deduplicating concurrent cold-start calls.
 */
export const ensureDbConnected = async () => {
  if (appState.dbReady) return true;
  if (!connectPromise) {
    connectPromise = prisma
      .$connect()
      .then(async () => {
        // Ensure PostgreSQL enum includes PACKED & DISPATCHED even if db push wasn't run
        await prisma.$executeRawUnsafe(`ALTER TYPE "ShipmentStatus" ADD VALUE IF NOT EXISTS 'PACKED'`).catch(() => {});
        await prisma.$executeRawUnsafe(`ALTER TYPE "ShipmentStatus" ADD VALUE IF NOT EXISTS 'DISPATCHED'`).catch(() => {});
        appState.dbReady = true;
        return true;
      })
      .catch((err) => {
        connectPromise = null;
        throw err;
      });
  }
  return connectPromise;
};

export default prisma;
