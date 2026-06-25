import { prisma } from '../../lib/db.js'
import { hashPassword } from '../../lib/password.js'
import { Errors } from '../../lib/errors.js'
import { cacheDel } from '../../lib/redis.js'
import { paginated } from '@zfxcloud/types'
import type { CreateClientInput, UpdateClientInput, ClientListQuery } from '@zfxcloud/types'

const CLIENT_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  document: true,
  isActive: true,
  pendingInvite: true,
  lastLoginAt: true,
  createdAt: true,
  subscription: { include: { plan: true } },
  services: { include: { service: true } },
} as const

export const ClientsService = {
  // callerId + callerRole: filtra por acesso se for sub_admin
  async list(query: ClientListQuery, callerId: string, callerRole: string) {
    const { page, limit, search, isActive } = query
    const skip = (page - 1) * limit

    const baseWhere = {
      role: 'CLIENT' as const,
      ...(isActive !== undefined ? { isActive } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    }

    // Sub_admin só vê clientes atribuídos a ele
    if (callerRole === 'ADMIN') {
      const access = await prisma.adminClientAccess.findMany({
        where: { adminId: callerId },
        select: { clientId: true },
      })
      const allowedIds = access.map((a) => a.clientId)

      const where = { ...baseWhere, id: { in: allowedIds } }
      const [items, total] = await Promise.all([
        prisma.user.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' }, select: CLIENT_SELECT }),
        prisma.user.count({ where }),
      ])
      return paginated(items, total, page, limit)
    }

    // MAIN_ADMIN vê todos
    const [items, total] = await Promise.all([
      prisma.user.findMany({ where: baseWhere, skip, take: limit, orderBy: { createdAt: 'desc' }, select: CLIENT_SELECT }),
      prisma.user.count({ where: baseWhere }),
    ])
    return paginated(items, total, page, limit)
  },

  async findById(id: string, callerId: string, callerRole: string) {
    if (callerRole === 'ADMIN') {
      const access = await prisma.adminClientAccess.findUnique({
        where: { adminId_clientId: { adminId: callerId, clientId: id } },
      })
      if (!access) throw Errors.FORBIDDEN()
    }

    const user = await prisma.user.findFirst({
      where: { id, role: 'CLIENT' },
      include: {
        subscription: { include: { plan: true } },
        services: { include: { service: true } },
        domains: true,
        hostingAccounts: { include: { emails: true } },
        invoices: { orderBy: { createdAt: 'desc' }, take: 5 },
        tickets: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    })

    if (!user) throw Errors.NOT_FOUND('Cliente')
    return user
  },

  async create(input: CreateClientInput) {
    const exists = await prisma.user.findUnique({ where: { email: input.email } })
    if (exists) throw Errors.CONFLICT('E-mail já cadastrado')

    const plan = await prisma.plan.findUnique({ where: { slug: input.planSlug } })
    if (!plan) throw Errors.NOT_FOUND('Plano')

    const startDate = input.planStartDate ? new Date(input.planStartDate) : new Date()
    const endDate = new Date(startDate.getTime() + plan.periodDays * 24 * 60 * 60 * 1000)

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        document: input.document,
        passwordHash: hashPassword(input.password),
        role: 'CLIENT',
        subscription: {
          create: { planId: plan.id, startDate, endDate, status: 'ACTIVE' },
        },
      },
      include: { subscription: { include: { plan: true } } },
    })

    await cacheDel('clients:*')
    return user
  },

  async update(id: string, input: UpdateClientInput) {
    const user = await prisma.user.findFirst({ where: { id, role: 'CLIENT' } })
    if (!user) throw Errors.NOT_FOUND('Cliente')

    const updated = await prisma.user.update({ where: { id }, data: input })
    await cacheDel(`clients:${id}`)
    return updated
  },

  async stats(callerId: string, callerRole: string) {
    if (callerRole === 'ADMIN') {
      const access = await prisma.adminClientAccess.findMany({
        where: { adminId: callerId },
        select: { clientId: true },
      })
      const ids = access.map((a) => a.clientId)
      const [total, active, pending] = await Promise.all([
        prisma.user.count({ where: { id: { in: ids }, role: 'CLIENT' } }),
        prisma.subscription.count({ where: { userId: { in: ids }, status: 'ACTIVE' } }),
        prisma.user.count({ where: { id: { in: ids }, pendingInvite: true } }),
      ])
      return { total, active, suspended: 0, pending }
    }

    const [total, active, suspended, pending] = await Promise.all([
      prisma.user.count({ where: { role: 'CLIENT' } }),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      prisma.subscription.count({ where: { status: 'SUSPENDED' } }),
      prisma.user.count({ where: { role: 'CLIENT', pendingInvite: true } }),
    ])
    return { total, active, suspended, pending }
  },
}
