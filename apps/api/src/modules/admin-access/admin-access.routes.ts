import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { AdminAccessService } from './admin-access.service.js'
import { success } from '@zfxcloud/types'

export const adminAccessRoutes: FastifyPluginAsyncZod = async (fastify) => {
  // GET /admin-access — lista sub_admins e seus clientes (só MAIN_ADMIN)
  fastify.get('/', {
    preHandler: [fastify.authenticateMainAdmin],
    schema: { tags: ['AdminAccess'], summary: 'Lista sub_admins e clientes atribuídos' },
  }, async (req, reply) => {
    const admins = await AdminAccessService.listAdmins()
    return reply.send(success(admins))
  })

  // GET /admin-access/:adminId/clients
  fastify.get('/:adminId/clients', {
    preHandler: [fastify.authenticateMainAdmin],
    schema: {
      params: z.object({ adminId: z.string() }),
      tags: ['AdminAccess'],
      summary: 'Clientes de um sub_admin',
    },
  }, async (req, reply) => {
    const clients = await AdminAccessService.getAdminClients(req.params.adminId)
    return reply.send(success(clients))
  })

  // POST /admin-access/:adminId/assign
  fastify.post('/:adminId/assign', {
    preHandler: [fastify.authenticateMainAdmin],
    schema: {
      params: z.object({ adminId: z.string() }),
      body: z.object({ clientIds: z.array(z.string()).min(1) }),
      tags: ['AdminAccess'],
      summary: 'Atribuir clientes a um sub_admin',
    },
  }, async (req, reply) => {
    const result = await AdminAccessService.assignClients(req.params.adminId, req.body.clientIds)
    return reply.send(success(result, `${result.assigned} cliente(s) atribuído(s)`))
  })

  // DELETE /admin-access/:adminId/clients/:clientId
  fastify.delete('/:adminId/clients/:clientId', {
    preHandler: [fastify.authenticateMainAdmin],
    schema: {
      params: z.object({ adminId: z.string(), clientId: z.string() }),
      tags: ['AdminAccess'],
      summary: 'Revogar acesso de sub_admin a cliente',
    },
  }, async (req, reply) => {
    await AdminAccessService.revokeAccess(req.params.adminId, req.params.clientId)
    return reply.send(success(null, 'Acesso revogado'))
  })
}
