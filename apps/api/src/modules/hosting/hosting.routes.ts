import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { HostingService } from './hosting.service.js'
import { CreateHostingAccountSchema, UpdateHostingSchema, success } from '@zfxcloud/types'

export const hostingRoutes: FastifyPluginAsyncZod = async (fastify) => {
  // GET /hosting — contas do cliente autenticado
  fastify.get('/', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Hosting'], summary: 'Minhas contas de hospedagem' },
  }, async (req, reply) => {
    const accounts = await HostingService.getForUser(req.user.sub)
    return reply.send(success(accounts))
  })

  // GET /hosting/:id — detalhe de conta
  fastify.get('/:id', {
    preHandler: [fastify.authenticate],
    schema: {
      params: z.object({ id: z.string() }),
      tags: ['Hosting'],
      summary: 'Detalhes da conta de hospedagem',
    },
  }, async (req, reply) => {
    const userId = req.user.role === 'ADMIN' ? undefined : req.user.sub
    const account = await HostingService.getById(req.params.id, userId)
    return reply.send(success(account))
  })

  // ─── Admin ────────────────────────────────────────────────────────────────

  // GET /hosting/admin/all
  fastify.get('/admin/all', {
    preHandler: [fastify.authenticateAdmin],
    schema: { tags: ['Hosting'], summary: 'Todas as contas (admin)' },
  }, async (req, reply) => {
    const accounts = await HostingService.listAll()
    return reply.send(success(accounts))
  })

  // POST /hosting
  fastify.post('/', {
    preHandler: [fastify.authenticateAdmin],
    schema: { body: CreateHostingAccountSchema, tags: ['Hosting'], summary: 'Criar conta de hospedagem' },
  }, async (req, reply) => {
    const account = await HostingService.create(req.body)
    return reply.status(201).send(success(account, 'Conta criada com sucesso'))
  })

  // PATCH /hosting/:id
  fastify.patch('/:id', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ id: z.string() }),
      body: UpdateHostingSchema,
      tags: ['Hosting'],
      summary: 'Atualizar conta de hospedagem',
    },
  }, async (req, reply) => {
    const account = await HostingService.update(req.params.id, req.body)
    return reply.send(success(account, 'Conta atualizada'))
  })

  // POST /hosting/:id/sync — sincroniza status de um site com Hostinger
  fastify.post('/:id/sync', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ id: z.string() }),
      tags: ['Hosting'],
      summary: 'Sincronizar status com Hostinger',
    },
  }, async (req, reply) => {
    const result = await HostingService.syncUsage(req.params.id)
    return reply.send(success(result, 'Sincronização concluída'))
  })

  // POST /hosting/admin/sync-all — sincroniza todas as contas com a Hostinger
  fastify.post('/admin/sync-all', {
    preHandler: [fastify.authenticateAdmin],
    schema: { tags: ['Hosting'], summary: 'Sincronizar todas as contas com Hostinger' },
  }, async (req, reply) => {
    const result = await HostingService.syncAll()
    return reply.send(success(result, `${result.synced}/${result.total} contas sincronizadas`))
  })
}
