import { prisma } from '../../lib/db.js'
import { Errors } from '../../lib/errors.js'
import type { CreateZfxServiceInput, AssignServiceInput, UpdateClientServiceInput } from '@zfxcloud/types'

export const ServicesService = {
  // ─── Catálogo (MAIN_ADMIN) ─────────────────────────────────────────────────

  async listCatalog() {
    return prisma.zfxService.findMany({ orderBy: { name: 'asc' } })
  },

  async createService(input: CreateZfxServiceInput) {
    const exists = await prisma.zfxService.findUnique({ where: { slug: input.slug } })
    if (exists) throw Errors.CONFLICT(`Serviço "${input.slug}" já existe`)

    return prisma.zfxService.create({ data: input })
  },

  async toggleService(id: string) {
    const service = await prisma.zfxService.findUnique({ where: { id } })
    if (!service) throw Errors.NOT_FOUND('Serviço')
    return prisma.zfxService.update({ where: { id }, data: { isActive: !service.isActive } })
  },

  // ─── Cotas por cliente (ADMIN / MAIN_ADMIN) ────────────────────────────────

  async getClientServices(userId: string) {
    return prisma.clientService.findMany({
      where: { userId },
      include: { service: true },
      orderBy: { createdAt: 'asc' },
    })
  },

  async assign(input: AssignServiceInput) {
    const user = await prisma.user.findFirst({ where: { id: input.userId, role: 'CLIENT' } })
    if (!user) throw Errors.NOT_FOUND('Cliente')

    const service = await prisma.zfxService.findUnique({ where: { id: input.serviceId } })
    if (!service) throw Errors.NOT_FOUND('Serviço')

    const exists = await prisma.clientService.findUnique({
      where: { userId_serviceId: { userId: input.userId, serviceId: input.serviceId } },
    })
    if (exists) throw Errors.CONFLICT('Cliente já possui esta cota')

    return prisma.clientService.create({
      data: {
        userId: input.userId,
        serviceId: input.serviceId,
        endDate: input.endDate ? new Date(input.endDate) : null,
        metadata: input.metadata ?? null,
      },
      include: { service: true },
    })
  },

  async updateClientService(id: string, input: UpdateClientServiceInput) {
    const cs = await prisma.clientService.findUnique({ where: { id } })
    if (!cs) throw Errors.NOT_FOUND('Cota')

    return prisma.clientService.update({
      where: { id },
      data: {
        ...input,
        endDate: input.endDate !== undefined ? (input.endDate ? new Date(input.endDate) : null) : undefined,
      },
      include: { service: true },
    })
  },

  async removeClientService(id: string) {
    const cs = await prisma.clientService.findUnique({ where: { id } })
    if (!cs) throw Errors.NOT_FOUND('Cota')
    await prisma.clientService.delete({ where: { id } })
  },

  // ─── Portal do cliente — somente cotas ativas dele ─────────────────────────

  async getMyServices(userId: string) {
    return prisma.clientService.findMany({
      where: { userId, status: 'ACTIVE' },
      include: { service: true },
      orderBy: { createdAt: 'asc' },
    })
  },
}
