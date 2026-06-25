import { prisma } from '../../lib/db.js'
import { Errors } from '../../lib/errors.js'
import { paginated } from '@zfxcloud/types'
import type {
  CreateTicketInput,
  ReplyTicketInput,
  UpdateTicketInput,
  TicketListQuery,
} from '@zfxcloud/types'

export const SupportService = {
  async list(query: TicketListQuery, userId?: string) {
    const { page, limit, status, priority } = query
    const skip = (page - 1) * limit

    const where = {
      ...(userId ? { userId } : {}),
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
    }

    const [items, total] = await Promise.all([
      prisma.supportTicket.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { messages: true } },
        },
      }),
      prisma.supportTicket.count({ where }),
    ])

    return paginated(
      items.map((t) => ({ ...t, messageCount: t._count.messages })),
      total,
      page,
      limit,
    )
  },

  async getById(id: string, userId?: string) {
    const ticket = await prisma.supportTicket.findFirst({
      where: { id, ...(userId ? { userId } : {}) },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        messages: {
          where: userId ? { isInternal: false } : {},
          orderBy: { createdAt: 'asc' },
        },
      },
    })

    if (!ticket) throw Errors.NOT_FOUND('Ticket')
    return ticket
  },

  async create(userId: string, input: CreateTicketInput) {
    return prisma.supportTicket.create({
      data: {
        userId,
        subject: input.subject,
        priority: input.priority,
        messages: {
          create: {
            authorId: userId,
            authorRole: 'CLIENT',
            body: input.body,
          },
        },
      },
      include: { messages: true },
    })
  },

  async reply(ticketId: string, authorId: string, authorRole: 'CLIENT' | 'ADMIN', input: ReplyTicketInput) {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } })
    if (!ticket) throw Errors.NOT_FOUND('Ticket')

    if (ticket.status === 'CLOSED') {
      throw new Error('Ticket encerrado. Abra um novo chamado.')
    }

    // Cliente só pode responder os próprios tickets
    if (authorRole === 'CLIENT' && ticket.userId !== authorId) {
      throw Errors.FORBIDDEN()
    }

    const newStatus =
      authorRole === 'ADMIN' ? 'WAITING_CLIENT' : 'IN_PROGRESS'

    const [message] = await prisma.$transaction([
      prisma.ticketMessage.create({
        data: {
          ticketId,
          authorId,
          authorRole,
          body: input.body,
          isInternal: authorRole === 'ADMIN' ? (input.isInternal ?? false) : false,
        },
      }),
      prisma.supportTicket.update({
        where: { id: ticketId },
        data: { status: newStatus, updatedAt: new Date() },
      }),
    ])

    return message
  },

  async update(id: string, input: UpdateTicketInput) {
    const ticket = await prisma.supportTicket.findUnique({ where: { id } })
    if (!ticket) throw Errors.NOT_FOUND('Ticket')

    const data: Record<string, unknown> = { ...input }

    if (input.status === 'RESOLVED') data['resolvedAt'] = new Date()
    if (input.status === 'CLOSED') data['closedAt'] = new Date()

    return prisma.supportTicket.update({ where: { id }, data })
  },

  async stats(userId?: string) {
    const where = userId ? { userId } : {}

    const [open, inProgress, resolved, total] = await Promise.all([
      prisma.supportTicket.count({ where: { ...where, status: 'OPEN' } }),
      prisma.supportTicket.count({ where: { ...where, status: 'IN_PROGRESS' } }),
      prisma.supportTicket.count({ where: { ...where, status: 'RESOLVED' } }),
      prisma.supportTicket.count({ where }),
    ])

    const hoursUsed = await prisma.supportTicket.aggregate({
      where: { ...where, status: { in: ['RESOLVED', 'CLOSED'] } },
      _sum: { hoursUsed: true },
    })

    return {
      open,
      inProgress,
      resolved,
      total,
      totalHoursUsed: hoursUsed._sum.hoursUsed ?? 0,
    }
  },
}
