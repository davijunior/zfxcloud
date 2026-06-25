import { prisma } from '../../lib/db.js'
import { Errors } from '../../lib/errors.js'

export const AdminAccessService = {
  // Lista todos os sub_admins com seus clientes atribuídos
  async listAdmins() {
    return prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        adminAccess: {
          include: {
            client: { select: { id: true, name: true, email: true, isActive: true } },
          },
        },
      },
      orderBy: { name: 'asc' },
    })
  },

  // Lista os clientes atribuídos a um sub_admin específico
  async getAdminClients(adminId: string) {
    const admin = await prisma.user.findFirst({
      where: { id: adminId, role: { in: ['ADMIN', 'MAIN_ADMIN'] } },
    })
    if (!admin) throw Errors.NOT_FOUND('Admin')

    const access = await prisma.adminClientAccess.findMany({
      where: { adminId },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            pendingInvite: true,
            subscription: { include: { plan: true } },
            services: { include: { service: true } },
          },
        },
      },
    })

    return access.map((a) => a.client)
  },

  // Atribui um ou mais clientes a um sub_admin
  async assignClients(adminId: string, clientIds: string[]) {
    const admin = await prisma.user.findFirst({ where: { id: adminId, role: 'ADMIN' } })
    if (!admin) throw Errors.NOT_FOUND('Sub_admin')

    const clients = await prisma.user.findMany({
      where: { id: { in: clientIds }, role: 'CLIENT' },
    })
    if (clients.length !== clientIds.length) throw Errors.NOT_FOUND('Um ou mais clientes')

    await prisma.adminClientAccess.createMany({
      data: clientIds.map((clientId) => ({ adminId, clientId })),
      skipDuplicates: true,
    })

    return { assigned: clientIds.length }
  },

  // Remove acesso de um sub_admin a um cliente
  async revokeAccess(adminId: string, clientId: string) {
    const access = await prisma.adminClientAccess.findUnique({
      where: { adminId_clientId: { adminId, clientId } },
    })
    if (!access) throw Errors.NOT_FOUND('Acesso')

    await prisma.adminClientAccess.delete({
      where: { adminId_clientId: { adminId, clientId } },
    })
  },

  // Verifica se um admin tem acesso a um cliente (usado internamente)
  async hasAccess(adminId: string, clientId: string, role: string): Promise<boolean> {
    if (role === 'MAIN_ADMIN') return true

    const access = await prisma.adminClientAccess.findUnique({
      where: { adminId_clientId: { adminId, clientId } },
    })
    return access !== null
  },
}
