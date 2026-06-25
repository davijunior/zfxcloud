import { prisma } from '../../lib/db.js'
import { Errors } from '../../lib/errors.js'
import { cacheGet, cacheSet, cacheDel } from '../../lib/redis.js'
import { Hostinger } from '../../lib/hostinger.js'
import type { CreateHostingAccountInput, UpdateHostingInput } from '@zfxcloud/types'

export const HostingService = {
  async getForUser(userId: string) {
    const cacheKey = `hosting:${userId}`
    const cached = await cacheGet(cacheKey)
    if (cached) return cached

    const accounts = await prisma.hostingAccount.findMany({
      where: { userId },
      include: { emails: true },
      orderBy: { createdAt: 'asc' },
    })

    await cacheSet(cacheKey, accounts, 60 * 5)
    return accounts
  },

  async getById(id: string, userId?: string) {
    const account = await prisma.hostingAccount.findFirst({
      where: { id, ...(userId ? { userId } : {}) },
      include: { emails: true },
    })

    if (!account) throw Errors.NOT_FOUND('Conta de hospedagem')
    return account
  },

  async create(input: CreateHostingAccountInput) {
    const account = await prisma.hostingAccount.create({
      data: {
        userId: input.userId,
        label: input.label,
        primaryDomain: input.primaryDomain,
        diskLimitMB: input.diskLimitMB,
        bandwidthLimitMB: input.bandwidthLimitMB,
        phpVersion: input.phpVersion,
        hostingerUsername: input.hostingerUsername,
      },
      include: { emails: true },
    })

    await cacheDel(`hosting:${input.userId}`)
    return account
  },

  async update(id: string, input: UpdateHostingInput) {
    const account = await prisma.hostingAccount.findUnique({ where: { id } })
    if (!account) throw Errors.NOT_FOUND('Conta de hospedagem')

    const updated = await prisma.hostingAccount.update({
      where: { id },
      data: input,
      include: { emails: true },
    })

    await cacheDel(`hosting:${account.userId}`)
    return updated
  },

  // Sincroniza status do website com a Hostinger pelo domínio principal
  async syncUsage(accountId: string) {
    const account = await prisma.hostingAccount.findUnique({ where: { id: accountId } })
    if (!account) return null

    try {
      const { data: websites } = await Hostinger.listWebsites()
      const site = websites.find((w) => w.domain === account.primaryDomain)
      if (!site) return null

      const updated = await prisma.hostingAccount.update({
        where: { id: accountId },
        data: {
          status: site.is_enabled ? 'ACTIVE' : 'SUSPENDED',
          lastSyncAt: new Date(),
        },
      })

      await cacheDel(`hosting:${account.userId}`)
      return updated
    } catch {
      return null
    }
  },

  // Sincroniza todas as contas comparando com a lista real da Hostinger
  async syncAll() {
    const { data: websites } = await Hostinger.listWebsites()
    const accounts = await prisma.hostingAccount.findMany()

    const results: Array<{ domain: string; updated: boolean }> = []

    for (const account of accounts) {
      const site = websites.find((w) => w.domain === account.primaryDomain)
      if (!site) {
        results.push({ domain: account.primaryDomain, updated: false })
        continue
      }

      await prisma.hostingAccount.update({
        where: { id: account.id },
        data: {
          status: site.is_enabled ? 'ACTIVE' : 'SUSPENDED',
          lastSyncAt: new Date(),
        },
      })

      await cacheDel(`hosting:${account.userId}`)
      results.push({ domain: account.primaryDomain, updated: true })
    }

    return {
      total: accounts.length,
      synced: results.filter((r) => r.updated).length,
      notFound: results.filter((r) => !r.updated).map((r) => r.domain),
    }
  },

  async listAll() {
    return prisma.hostingAccount.findMany({
      include: { user: { select: { id: true, name: true, email: true } }, emails: true },
      orderBy: { createdAt: 'desc' },
    })
  },
}
