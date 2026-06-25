/**
 * Seed inicial — cria planos padrão e admin
 * Execute com: pnpm db:seed (na raiz de packages/database)
 */
import { PrismaClient } from './generated/client/index.js'
import { hash } from 'node:crypto'
import { scryptSync, randomBytes } from 'node:crypto'

const prisma = new PrismaClient()

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derivedKey = scryptSync(password, salt, 64)
  return `${salt}:${derivedKey.toString('hex')}`
}

async function main() {
  console.log('🌱 Iniciando seed...')

  // ─── Planos ──────────────────────────────────────────────────────────────
  const plans = await Promise.all([
    prisma.plan.upsert({
      where: { slug: 'monthly' },
      update: {},
      create: {
        name: 'Mensal',
        slug: 'monthly',
        description: 'Plano mensal com renovação automática',
        priceInCents: 3999,
        periodDays: 30,
        supportHours: 10,
        diskGB: 10,
        emailAccounts: 5,
        maxDomains: 1,
      },
    }),
    prisma.plan.upsert({
      where: { slug: 'semester' },
      update: {},
      create: {
        name: 'Semestral',
        slug: 'semester',
        description: 'Plano semestral com desconto',
        priceInCents: 21499,
        periodDays: 180,
        supportHours: 15,
        diskGB: 15,
        emailAccounts: 5,
        maxDomains: 2,
      },
    }),
    prisma.plan.upsert({
      where: { slug: 'annual' },
      update: {},
      create: {
        name: 'Anual',
        slug: 'annual',
        description: 'Plano anual com maior economia',
        priceInCents: 40699,
        periodDays: 365,
        supportHours: 20,
        diskGB: 20,
        emailAccounts: 5,
        maxDomains: 3,
      },
    }),
  ])

  console.log(`✅ ${plans.length} planos criados`)

  // ─── Admin padrão ─────────────────────────────────────────────────────────
  const adminEmail = process.env['ADMIN_EMAIL'] ?? 'admin@zfxsoftware.com'
  const adminPassword = process.env['ADMIN_PASSWORD'] ?? 'Admin@ZFX2024!'

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: 'ZFX Admin',
      role: 'ADMIN',
      passwordHash: hashPassword(adminPassword),
    },
  })

  console.log(`✅ Admin criado: ${admin.email}`)

  // ─── Cliente de teste ─────────────────────────────────────────────────────
  const clientEmail = process.env['CLIENT_EMAIL'] ?? 'cliente@teste.com'
  const clientPassword = process.env['CLIENT_PASSWORD'] ?? 'Cliente@ZFX2024!'

  const client = await prisma.user.upsert({
    where: { email: clientEmail },
    update: {},
    create: {
      email: clientEmail,
      name: 'Cliente Teste',
      role: 'CLIENT',
      passwordHash: hashPassword(clientPassword),
    },
  })

  // Cria subscription de teste para o cliente
  const planMonthly = plans[0]
  if (planMonthly) {
    await prisma.subscription.upsert({
      where: { userId: client.id },
      update: {},
      create: {
        userId: client.id,
        planId: planMonthly.id,
        status: 'ACTIVE',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    })
  }

  console.log(`✅ Cliente de teste criado: ${client.email}`)
  console.log('\n🎉 Seed concluído!')
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
