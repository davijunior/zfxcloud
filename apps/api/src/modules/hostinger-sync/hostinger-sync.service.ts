import { prisma } from '../../lib/db.js'
import { Hostinger } from '../../lib/hostinger.js'
import { hashPassword } from '../../lib/password.js'

// Domínios próprios da ZFX — não viram clientes
const ZFX_DOMAINS = new Set(['zfxsoftware.com', 'zfxsoftware.cloud', 'knil.space'])

function isInternalDomain(domain: string) {
  return ZFX_DOMAINS.has(domain) || domain.endsWith('.hostingersite.com')
}

// Extrai nome legível de um domínio (ex: "northvalley.digital" → "North Valley Digital")
function domainToName(domain: string): string {
  const base = domain.split('.')[0]
  return base
    .replace(/-/g, ' ')
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export const HostingerSyncService = {
  // Retorna sites da Hostinger que ainda não têm cliente no ZFX
  async previewNew() {
    const { data: websites } = await Hostinger.listWebsites()
    const clientDomains = websites
      .filter((w) => !isInternalDomain(w.domain) && w.vhost_type !== 'subdomain')
      .map((w) => w.domain)

    const existing = await prisma.hostingAccount.findMany({
      where: { primaryDomain: { in: clientDomains } },
      select: { primaryDomain: true },
    })
    const existingDomains = new Set(existing.map((h) => h.primaryDomain))

    return clientDomains
      .filter((d) => !existingDomains.has(d))
      .map((domain) => {
        const site = websites.find((w) => w.domain === domain)!
        return {
          domain,
          suggestedName: domainToName(domain),
          createdAt: site.created_at,
          vhost_type: site.vhost_type,
        }
      })
  },

  // Importa sites novos da Hostinger como clientes pending no ZFX
  async importNew(domains?: string[]) {
    const newSites = await HostingerSyncService.previewNew()
    const toImport = domains
      ? newSites.filter((s) => domains.includes(s.domain))
      : newSites

    const created: Array<{ domain: string; userId: string; name: string }> = []

    for (const site of toImport) {
      // Cria usuário CLIENT pendingInvite — email placeholder até admin preencher
      const placeholderEmail = `pendente@${site.domain}`
      const existing = await prisma.user.findUnique({ where: { email: placeholderEmail } })
      if (existing) continue

      const plan = await prisma.plan.findFirst({ where: { slug: 'basico' } })

      const user = await prisma.user.create({
        data: {
          name: site.suggestedName,
          email: placeholderEmail,
          passwordHash: hashPassword(Math.random().toString(36).slice(2, 12)),
          role: 'CLIENT',
          isActive: false,
          pendingInvite: true,
          ...(plan
            ? {
                subscription: {
                  create: {
                    planId: plan.id,
                    status: 'ACTIVE',
                    startDate: new Date(),
                    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                  },
                },
              }
            : {}),
        },
      })

      await prisma.hostingAccount.create({
        data: {
          userId: user.id,
          label: 'Site Principal',
          primaryDomain: site.domain,
          hostingerUsername: 'u773415888',
          diskLimitMB: 5120,
          bandwidthLimitMB: 102400,
          status: 'ACTIVE',
          lastSyncAt: new Date(),
        },
      })

      created.push({ domain: site.domain, userId: user.id, name: site.suggestedName })
    }

    return { imported: created.length, clients: created }
  },

  // Sincronização completa — atualiza status dos sites já cadastrados + importa novos
  async fullSync() {
    const [importResult, hostingSync, domainSync] = await Promise.all([
      HostingerSyncService.importNew(),
      syncHostingStatus(),
      syncDomainExpiry(),
    ])

    return {
      newClientsImported: importResult.imported,
      newClients: importResult.clients,
      hostingStatusUpdated: hostingSync,
      domainsUpdated: domainSync,
    }
  },

  // Ativa o cliente e define email/nome real — usado quando admin envia o acesso
  async activateClient(userId: string, email: string, name: string, password: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user || !user.pendingInvite) return null

    // Garante que o novo email não conflita com outro usuário
    const emailConflict = await prisma.user.findUnique({ where: { email } })
    if (emailConflict && emailConflict.id !== userId) {
      throw new Error('E-mail já está em uso')
    }

    return prisma.user.update({
      where: { id: userId },
      data: {
        email,
        name,
        passwordHash: hashPassword(password),
        isActive: true,
        pendingInvite: false,
      },
    })
  },
}

async function syncHostingStatus() {
  try {
    const { data: websites } = await Hostinger.listWebsites()
    const accounts = await prisma.hostingAccount.findMany()
    let updated = 0

    for (const account of accounts) {
      const site = websites.find((w) => w.domain === account.primaryDomain)
      if (!site) continue
      await prisma.hostingAccount.update({
        where: { id: account.id },
        data: { status: site.is_enabled ? 'ACTIVE' : 'SUSPENDED', lastSyncAt: new Date() },
      })
      updated++
    }
    return updated
  } catch {
    return 0
  }
}

async function syncDomainExpiry() {
  try {
    const hDomains = await Hostinger.listDomains()
    const registered = hDomains.filter((d) => d.type === 'domain')
    const dbDomains = await prisma.domain.findMany()
    let updated = 0

    for (const dbDomain of dbDomains) {
      const hDomain = registered.find((d) => d.domain === dbDomain.name)
      if (!hDomain?.expires_at) continue
      const expiresAt = new Date(hDomain.expires_at)
      const now = new Date()
      const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
      const status = expiresAt < now ? 'EXPIRED' : expiresAt < thirtyDays ? 'EXPIRING_SOON' : 'ACTIVE'
      await prisma.domain.update({ where: { id: dbDomain.id }, data: { expiresAt, status } })
      updated++
    }
    return updated
  } catch {
    return 0
  }
}
