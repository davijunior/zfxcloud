import { PrismaClient } from '../src/generated/client/index.js'
import { scryptSync, randomBytes } from 'crypto'

const prisma = new PrismaClient()

// Mesmo algoritmo de apps/api/src/lib/password.ts
function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString('hex')
  const derivedKey = scryptSync(plain, salt, 64)
  return `${salt}:${derivedKey.toString('hex')}`
}

async function main() {
  console.log('🌱 Iniciando seed com dados reais da Hostinger...\n')

  // ─── Planos ZFX ────────────────────────────────────────────────────────────
  const planos = await Promise.all([
    prisma.plan.upsert({
      where: { slug: 'basico' },
      update: {},
      create: {
        name: 'Básico',
        slug: 'basico',
        description: 'Site institucional com domínio e e-mail profissional',
        priceInCents: 9900,
        periodDays: 30,
        supportHours: 1,
        diskGB: 5,
        emailAccounts: 2,
        maxDomains: 1,
      },
    }),
    prisma.plan.upsert({
      where: { slug: 'profissional' },
      update: {},
      create: {
        name: 'Profissional',
        slug: 'profissional',
        description: 'Site + blog + e-commerce leve, até 3 domínios',
        priceInCents: 19900,
        periodDays: 30,
        supportHours: 3,
        diskGB: 20,
        emailAccounts: 10,
        maxDomains: 3,
      },
    }),
    prisma.plan.upsert({
      where: { slug: 'empresarial' },
      update: {},
      create: {
        name: 'Empresarial',
        slug: 'empresarial',
        description: 'Projetos customizados, suporte prioritário, recursos ilimitados',
        priceInCents: 49900,
        periodDays: 30,
        supportHours: 10,
        diskGB: 50,
        emailAccounts: 50,
        maxDomains: 10,
      },
    }),
  ])
  console.log(`✅ ${planos.length} planos criados/verificados`)

  // ─── Catálogo de serviços ZFX (cotas) ─────────────────────────────────────
  const [svcCloud, svcCRM] = await Promise.all([
    prisma.zfxService.upsert({
      where: { slug: 'cloud' },
      update: {},
      create: {
        name: 'Nuvem ZFX',
        slug: 'cloud',
        description: 'Hospedagem gerenciada na nuvem ZFX — site, e-mail e suporte inclusos',
        priceInCents: 9900,
      },
    }),
    prisma.zfxService.upsert({
      where: { slug: 'crm' },
      update: {},
      create: {
        name: 'CRM ZFX',
        slug: 'crm',
        description: 'Sistema de gestão de clientes e leads — acesso ao Veridi CRM',
        priceInCents: 19900,
      },
    }),
  ])
  console.log('✅ Catálogo de serviços: Nuvem ZFX + CRM ZFX')

  // ─── MAIN_ADMIN (ZFX Admin) ────────────────────────────────────────────────
  const mainAdmin = await prisma.user.upsert({
    where: { email: 'admin@zfxsoftware.com' },
    update: { role: 'MAIN_ADMIN' },
    create: {
      email: 'admin@zfxsoftware.com',
      name: 'ZFX Admin',
      role: 'MAIN_ADMIN',
      passwordHash: hashPassword('ZFX@2026'),
      isActive: true,
    },
  })
  console.log(`✅ MAIN_ADMIN: ${mainAdmin.email}`)

  // ─── SUB_ADMIN (Leonardo) ──────────────────────────────────────────────────
  const subAdmin = await prisma.user.upsert({
    where: { email: 'leonarman01@gmail.com' },
    update: { role: 'ADMIN' },
    create: {
      email: 'leonarman01@gmail.com',
      name: 'Leonardo (ZFX Software)',
      role: 'ADMIN',
      passwordHash: hashPassword('ZFX@2026'),
      isActive: true,
    },
  })
  console.log(`✅ SUB_ADMIN: ${subAdmin.email}`)

  // ─── Clientes reais da Hostinger ──────────────────────────────────────────
  type ClientDef = {
    name: string
    email: string
    domain: string
    registrar: string | null
    expiresAt: Date | null
    planSlug: string
    diskLimitMB: number
    label: string
    services: string[] // slugs dos serviços contratados
  }

  const clientDefs: ClientDef[] = [
    {
      name: 'LS Agro Advocacia',
      email: 'contato@lsagroadvocacia.com.br',
      domain: 'lsagroadvocacia.com.br',
      registrar: 'Hostinger',
      expiresAt: new Date('2026-12-31T15:35:31Z'),
      planSlug: 'profissional',
      diskLimitMB: 20480,
      label: 'Site Institucional',
      services: ['cloud'],
    },
    {
      name: 'Clara Seguros',
      email: 'contato@claraseguros.com.br',
      domain: 'claraseguros.com.br',
      registrar: null,
      expiresAt: null,
      planSlug: 'basico',
      diskLimitMB: 5120,
      label: 'Site Institucional',
      services: ['cloud'], // 1 cota: nuvem
    },
    {
      name: 'North Valley Digital',
      email: 'contato@northvalley.digital',
      domain: 'northvalley.digital',
      registrar: 'Hostinger',
      expiresAt: new Date('2027-03-13T17:15:38Z'),
      planSlug: 'profissional',
      diskLimitMB: 20480,
      label: 'Site Corporativo',
      services: ['cloud'],
    },
    {
      name: 'Fazzini Treinamentos',
      email: 'contato@fazzinitreinamentos.com',
      domain: 'fazzinitreinamentos.com',
      registrar: 'Hostinger',
      expiresAt: new Date('2027-04-08T15:45:56Z'),
      planSlug: 'profissional',
      diskLimitMB: 20480,
      label: 'Site e Portal de Cursos',
      services: ['cloud', 'crm'], // 2 cotas: nuvem + CRM
    },
    {
      name: 'AH Gestão',
      email: 'contato@ahgestao.com',
      domain: 'ahgestao.com',
      registrar: null,
      expiresAt: null,
      planSlug: 'basico',
      diskLimitMB: 5120,
      label: 'Site Institucional',
      services: ['cloud'],
    },
    {
      name: 'Bio Lacerda',
      email: 'contato@biolacerda.com',
      domain: 'biolacerda.com',
      registrar: null,
      expiresAt: null,
      planSlug: 'basico',
      diskLimitMB: 5120,
      label: 'Site Profissional',
      services: ['cloud'],
    },
    {
      name: 'Meta Arquitetura',
      email: 'contato@metaarquitetura.arq.br',
      domain: 'metaarquitetura.arq.br',
      registrar: null,
      expiresAt: null,
      planSlug: 'basico',
      diskLimitMB: 5120,
      label: 'Site Institucional',
      services: ['cloud'],
    },
  ]

  const serviceMap: Record<string, string> = {
    cloud: svcCloud.id,
    crm: svcCRM.id,
  }

  const clientUsers: Array<{ id: string; name: string }> = []

  for (const def of clientDefs) {
    const planId = planos.find((p) => p.slug === def.planSlug)!.id

    const user = await prisma.user.upsert({
      where: { email: def.email },
      update: {},
      create: {
        email: def.email,
        name: def.name,
        role: 'CLIENT',
        passwordHash: hashPassword('ZFX@2026'),
        isActive: true,
        pendingInvite: false,
      },
    })

    // Assinatura
    await prisma.subscription.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        planId,
        status: 'ACTIVE',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        autoRenew: true,
      },
    })

    // Conta de hospedagem
    const existingHosting = await prisma.hostingAccount.findFirst({
      where: { userId: user.id, primaryDomain: def.domain },
    })
    if (!existingHosting) {
      await prisma.hostingAccount.create({
        data: {
          userId: user.id,
          label: def.label,
          primaryDomain: def.domain,
          hostingerUsername: 'u773415888',
          diskLimitMB: def.diskLimitMB,
          bandwidthLimitMB: 102400,
          status: 'ACTIVE',
          lastSyncAt: new Date(),
        },
      })
    }

    // Domínio (apenas os registrados na Hostinger)
    if (def.registrar) {
      await prisma.domain.upsert({
        where: { name: def.domain },
        update: { expiresAt: def.expiresAt, registrar: def.registrar },
        create: {
          userId: user.id,
          name: def.domain,
          registrar: def.registrar,
          status: 'ACTIVE',
          expiresAt: def.expiresAt,
          autoRenew: false,
          transferLocked: true,
        },
      })
    }

    // Cotas de serviço
    for (const slug of def.services) {
      const serviceId = serviceMap[slug]
      if (!serviceId) continue
      await prisma.clientService.upsert({
        where: { userId_serviceId: { userId: user.id, serviceId } },
        update: {},
        create: { userId: user.id, serviceId, status: 'ACTIVE' },
      })
    }

    clientUsers.push({ id: user.id, name: def.name })
    const cotasLabel = def.services.join(' + ')
    console.log(`  ✅ ${def.name} (${def.domain}) — cotas: ${cotasLabel}`)
  }

  // ─── Atribui todos os clientes ao sub_admin Leonardo ──────────────────────
  for (const client of clientUsers) {
    await prisma.adminClientAccess.upsert({
      where: { adminId_clientId: { adminId: subAdmin.id, clientId: client.id } },
      update: {},
      create: { adminId: subAdmin.id, clientId: client.id },
    })
  }
  console.log(`\n✅ ${clientUsers.length} clientes atribuídos ao sub_admin ${subAdmin.name}`)

  // ─── Domínios próprios ZFX ────────────────────────────────────────────────
  await prisma.domain.upsert({
    where: { name: 'zfxsoftware.com' },
    update: { expiresAt: new Date('2027-01-09T13:40:33Z') },
    create: {
      userId: mainAdmin.id,
      name: 'zfxsoftware.com',
      registrar: 'Hostinger',
      status: 'ACTIVE',
      expiresAt: new Date('2027-01-09T13:40:33Z'),
      autoRenew: false,
      transferLocked: true,
    },
  })

  await prisma.domain.upsert({
    where: { name: 'zfxsoftware.cloud' },
    update: { expiresAt: new Date('2026-12-30T20:34:06Z') },
    create: {
      userId: mainAdmin.id,
      name: 'zfxsoftware.cloud',
      registrar: 'Hostinger',
      status: 'ACTIVE',
      expiresAt: new Date('2026-12-30T20:34:06Z'),
      autoRenew: false,
      transferLocked: true,
    },
  })

  await prisma.domain.upsert({
    where: { name: 'knil.space' },
    update: { expiresAt: new Date('2027-03-28T16:34:14Z') },
    create: {
      userId: mainAdmin.id,
      name: 'knil.space',
      registrar: 'Hostinger',
      status: 'ACTIVE',
      expiresAt: new Date('2027-03-28T16:34:14Z'),
      autoRenew: false,
      transferLocked: true,
      notes: 'Domínio reservado — sem site ativo',
    },
  })

  console.log('✅ 3 domínios próprios ZFX cadastrados')
  console.log('\n🎉 Seed concluído!')
  console.log('   MAIN_ADMIN : admin@zfxsoftware.com  / ZFX@2026')
  console.log('   SUB_ADMIN  : leonarman01@gmail.com  / ZFX@2026')
  console.log('   Clientes   : contato@{dominio}      / ZFX@2026')
  console.log('   ⚠️  Altere as senhas após o primeiro login!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
