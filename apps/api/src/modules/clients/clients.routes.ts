import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { ClientsService } from './clients.service.js'
import {
  CreateClientSchema,
  UpdateClientSchema,
  ClientListQuerySchema,
  UpdateProfileSchema,
  success,
} from '@zfxcloud/types'

export const clientsRoutes: FastifyPluginAsyncZod = async (fastify) => {
  // ─── Rotas do próprio cliente (self) ────────────────────────────────────

  fastify.get('/me', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Clients'], summary: 'Meu perfil' },
  }, async (req, reply) => {
    const client = await ClientsService.findById(req.user.sub, req.user.sub, req.user.role)
    return reply.send(success(client))
  })

  fastify.patch('/me', {
    preHandler: [fastify.authenticate],
    schema: { body: UpdateProfileSchema, tags: ['Clients'], summary: 'Atualizar meu perfil' },
  }, async (req, reply) => {
    const updated = await ClientsService.update(req.user.sub, req.body)
    return reply.send(success(updated, 'Perfil atualizado'))
  })

  // ─── Rotas administrativas ───────────────────────────────────────────────

  fastify.get('/', {
    preHandler: [fastify.authenticateAdmin],
    schema: { querystring: ClientListQuerySchema, tags: ['Clients'], summary: 'Listar clientes' },
  }, async (req, reply) => {
    const result = await ClientsService.list(req.query, req.user.sub, req.user.role)
    return reply.send(success(result))
  })

  fastify.get('/stats', {
    preHandler: [fastify.authenticateAdmin],
    schema: { tags: ['Clients'], summary: 'Estatísticas de clientes' },
  }, async (req, reply) => {
    const stats = await ClientsService.stats(req.user.sub, req.user.role)
    return reply.send(success(stats))
  })

  fastify.post('/', {
    preHandler: [fastify.authenticateAdmin],
    schema: { body: CreateClientSchema, tags: ['Clients'], summary: 'Criar cliente' },
  }, async (req, reply) => {
    const client = await ClientsService.create(req.body)
    return reply.status(201).send(success(client, 'Cliente criado com sucesso'))
  })

  fastify.get('/:id', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ id: z.string() }),
      tags: ['Clients'],
      summary: 'Detalhes do cliente',
    },
  }, async (req, reply) => {
    const client = await ClientsService.findById(req.params.id, req.user.sub, req.user.role)
    return reply.send(success(client))
  })

  fastify.patch('/:id', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ id: z.string() }),
      body: UpdateClientSchema,
      tags: ['Clients'],
      summary: 'Atualizar cliente',
    },
  }, async (req, reply) => {
    const client = await ClientsService.update(req.params.id, req.body)
    return reply.send(success(client, 'Cliente atualizado'))
  })
}
