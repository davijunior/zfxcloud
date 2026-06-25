import { prisma } from '../../lib/db.js'
import { Errors } from '../../lib/errors.js'
import { Hostinger } from '../../lib/hostinger.js'
import type { CreateDomainInput, UpdateDomainInput } from '@zfxcloud/types'

export const DomainsService = {
  async getForUser(userId: string) {
    return prisma.domain.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    })
  },

  async getById(id: string, userId?: string) {
    const domain = await prisma.domain.findFirst({
      where: { id, ...(userId ? { userId } : {}) },
    })
    if (!domain) throw Errors.NOT_FOUND('Domínio')
    return domain
  },

  async create(input: CreateDomainInput) {
    const exists = await prisma.domain.findUnique({ where: { name: input.name } })
    if (exists) throw Errors.CONFLICT(`Domínio ${input.name} já está cadastrado`)

    return prisma.domain.create({
      data: {
        userId: input.userId,
        name: input.name.toLowerCase(),
        registrar: input.registrar,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        autoRenew: input.autoRenew,
        notes: input.notes,
      },
    })
  },

  async update(id: string, input: UpdateDomainInput) {
    const domain = await prisma.domain.findUnique({ where: { id } })
    if (!domain) throw Errors.NOT_FOUND('Domínio')

    return prisma.domain.update({
      where: { id },
      data: {
        ...input,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : undefined,
      },
    })
  },

  async delete(id: string) {
    const domain = await prisma.domain.findUnique({ where: { id } })
    if (!domain) throw Errors.NOT_FOUND('Domínio')
    await prisma.domain.delete({ where: { id } })
  },

  async listAll() {
    return prisma.domain.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { expiresAt: 'asc' },
    })
  },

  async getExpiringSoon(days = 30) {
    const threshold = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    return prisma.domain.findMany({
      where: {
        expiresAt: { lte: threshold, gte: new Date() },
        status: { not: 'EXPIRED' },
      },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { expiresAt: 'asc' },
    })
  },

  // Sincroniza expiração e status de todos os domínios cadastrados com a Hostinger
  async syncFromHostinger() {
    const hostingerDomains = await Hostinger.listDomains()
    // Considera apenas domínios registrados (não free_domain duplicados)
    const registered = hostingerDomains.filter((d) => d.type === 'domain')

    const dbDomains = await prisma.domain.findMany()
    const results: Array<{ name: string; updated: boolean; expiresAt: string | null }> = []

    for (const dbDomain of dbDomains) {
      const hDomain = registered.find((d) => d.domain === dbDomain.name)
      if (!hDomain) {
        results.push({ name: dbDomain.name, updated: false, expiresAt: null })
        continue
      }

      const expiresAt = hDomain.expires_at ? new Date(hDomain.expires_at) : null
      const now = new Date()
      const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

      let status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' = 'ACTIVE'
      if (expiresAt) {
        if (expiresAt < now) status = 'EXPIRED'
        else if (expiresAt < thirtyDays) status = 'EXPIRING_SOON'
      }

      await prisma.domain.update({
        where: { id: dbDomain.id },
        data: { expiresAt, status, registrar: 'Hostinger' },
      })

      results.push({ name: dbDomain.name, updated: true, expiresAt: hDomain.expires_at })
    }

    return {
      total: dbDomains.length,
      synced: results.filter((r) => r.updated).length,
      notFound: results.filter((r) => !r.updated).map((r) => r.name),
    }
  },
}
