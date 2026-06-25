import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { SupportService } from './support.service.js'
import {
  CreateTicketSchema,
  ReplyTicketSchema,
  UpdateTicketSchema,
  TicketListQuerySchema,
  success,
} from '@zfxcloud/types'

export const supportRoutes: FastifyPluginAsyncZod = async (fastify) => {
  // GET /support/stats — resumo de tickets do cliente
  fastify.get('/stats', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Support'], summary: 'Estatísticas de suporte' },
  }, async (req, reply) => {
    const userId = req.user.role === 'ADMIN' ? undefined : req.user.sub
    const stats = await SupportService.stats(userId)
    return reply.send(success(stats))
  })

  // GET /support/tickets — tickets do cliente
  fastify.get('/tickets', {
    preHandler: [fastify.authenticate],
    schema: { querystring: TicketListQuerySchema, tags: ['Support'], summary: 'Meus tickets' },
  }, async (req, reply) => {
    const userId = req.user.role === 'ADMIN' ? req.query.userId : req.user.sub
    const result = await SupportService.list(req.query, userId)
    return reply.send(success(result))
  })

  // GET /support/tickets/:id — detalhe do ticket
  fastify.get('/tickets/:id', {
    preHandler: [fastify.authenticate],
    schema: {
      params: z.object({ id: z.string() }),
      tags: ['Support'],
      summary: 'Detalhes do ticket',
    },
  }, async (req, reply) => {
    const userId = req.user.role === 'ADMIN' ? undefined : req.user.sub
    const ticket = await SupportService.getById(req.params.id, userId)
    return reply.send(success(ticket))
  })

  // POST /support/tickets — abrir ticket
  fastify.post('/tickets', {
    preHandler: [fastify.authenticate],
    schema: { body: CreateTicketSchema, tags: ['Support'], summary: 'Abrir ticket' },
  }, async (req, reply) => {
    const ticket = await SupportService.create(req.user.sub, req.body)
    return reply.status(201).send(success(ticket, 'Ticket aberto com sucesso'))
  })

  // POST /support/tickets/:id/reply — responder ticket
  fastify.post('/tickets/:id/reply', {
    preHandler: [fastify.authenticate],
    schema: {
      params: z.object({ id: z.string() }),
      body: ReplyTicketSchema,
      tags: ['Support'],
      summary: 'Responder ticket',
    },
  }, async (req, reply) => {
    const message = await SupportService.reply(
      req.params.id,
      req.user.sub,
      req.user.role,
      req.body,
    )
    return reply.status(201).send(success(message, 'Resposta enviada'))
  })

  // PATCH /support/tickets/:id — atualizar ticket (admin)
  fastify.patch('/tickets/:id', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ id: z.string() }),
      body: UpdateTicketSchema,
      tags: ['Support'],
      summary: 'Atualizar ticket (admin)',
    },
  }, async (req, reply) => {
    const ticket = await SupportService.update(req.params.id, req.body)
    return reply.send(success(ticket, 'Ticket atualizado'))
  })
}
