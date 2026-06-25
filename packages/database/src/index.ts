import { PrismaClient } from './generated/client/index.js'

// ─── Singleton global para evitar múltiplas conexões em dev (HMR) ──────────

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env['NODE_ENV'] === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

if (process.env['NODE_ENV'] !== 'production') {
  globalForPrisma.prisma = prisma
}

// Re-exporta tipos gerados pelo Prisma para uso nos outros packages
export * from './generated/client/index.js'
export type { PrismaClient } from './generated/client/index.js'
