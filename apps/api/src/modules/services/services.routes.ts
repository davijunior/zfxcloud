import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { ServicesService } from './services.service.js'
import {
  CreateZfxServiceSchema,
  AssignServiceSchema,
  UpdateClientServiceSchema,
  success,
} from '@zfxcloud/types'

export const servicesRoutes: FastifyPluginAsyncZod = async (fastify) => {
  // ─── Portal do cliente — minhas cotas ────────────────────────────────────

  fastify.get('/my', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Services'], summary: 'Minhas cotas de serviço' },
  }, async (req, reply) => {
    const services = await ServicesService.getMyServices(req.user.sub)
    return reply.send(success(services))
  })

  // ─── Admin — catálogo ────────────────────────────────────────────────────

  fastify.get('/catalog', {
    preHandler: [fastify.authenticateAdmin],
    schema: { tags: ['Services'], summary: 'Catálogo de serviços ZFX' },
  }, async (req, reply) => {
    const catalog = await ServicesService.listCatalog()
    return reply.send(success(catalog))
  })

  fastify.post('/catalog', {
    preHandler: [fastify.authenticateMainAdmin],
    schema: { body: CreateZfxServiceSchema, tags: ['Services'], summary: 'Criar serviço no catálogo' },
  }, async (req, reply) => {
    const service = await ServicesService.createService(req.body)
    return reply.status(201).send(success(service, 'Serviço criado'))
  })

  fastify.patch('/catalog/:id/toggle', {
    preHandler: [fastify.authenticateMainAdmin],
    schema: {
      params: z.object({ id: z.string() }),
      tags: ['Services'],
      summary: 'Ativar/desativar serviço',
    },
  }, async (req, reply) => {
    const service = await ServicesService.toggleService(req.params.id)
    return reply.send(success(service))
  })

  // ─── Admin — cotas por cliente ──────────────────────────────────────────

  fastify.get('/client/:userId', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ userId: z.string() }),
      tags: ['Services'],
      summary: 'Cotas de um cliente',
    },
  }, async (req, reply) => {
    const services = await ServicesService.getClientServices(req.params.userId)
    return reply.send(success(services))
  })

  fastify.post('/assign', {
    preHandler: [fastify.authenticateAdmin],
    schema: { body: AssignServiceSchema, tags: ['Services'], summary: 'Atribuir cota a cliente' },
  }, async (req, reply) => {
    const cs = await ServicesService.assign(req.body)
    return reply.status(201).send(success(cs, 'Cota atribuída'))
  })

  fastify.patch('/:id', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ id: z.string() }),
      body: UpdateClientServiceSchema,
      tags: ['Services'],
      summary: 'Atualizar cota do cliente',
    },
  }, async (req, reply) => {
    const cs = await ServicesService.updateClientService(req.params.id, req.body)
    return reply.send(success(cs))
  })

  fastify.delete('/:id', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ id: z.string() }),
      tags: ['Services'],
      summary: 'Remover cota do cliente',
    },
  }, async (req, reply) => {
    await ServicesService.removeClientService(req.params.id)
    return reply.send(success(null, 'Cota removida'))
  })
}
