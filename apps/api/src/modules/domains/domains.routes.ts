import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { DomainsService } from './domains.service.js'
import { CreateDomainSchema, UpdateDomainSchema, success } from '@zfxcloud/types'

export const domainsRoutes: FastifyPluginAsyncZod = async (fastify) => {
  // GET /domains
  fastify.get('/', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Domains'], summary: 'Meus domínios' },
  }, async (req, reply) => {
    const domains = await DomainsService.getForUser(req.user.sub)
    return reply.send(success(domains))
  })

  // GET /domains/:id
  fastify.get('/:id', {
    preHandler: [fastify.authenticate],
    schema: {
      params: z.object({ id: z.string() }),
      tags: ['Domains'],
      summary: 'Detalhes do domínio',
    },
  }, async (req, reply) => {
    const userId = req.user.role === 'ADMIN' ? undefined : req.user.sub
    const domain = await DomainsService.getById(req.params.id, userId)
    return reply.send(success(domain))
  })

  // ─── Admin ────────────────────────────────────────────────────────────────

  fastify.get('/admin/all', {
    preHandler: [fastify.authenticateAdmin],
    schema: { tags: ['Domains'], summary: 'Todos os domínios (admin)' },
  }, async (req, reply) => {
    const domains = await DomainsService.listAll()
    return reply.send(success(domains))
  })

  fastify.get('/admin/expiring', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      querystring: z.object({ days: z.coerce.number().default(30) }),
      tags: ['Domains'],
      summary: 'Domínios próximos do vencimento',
    },
  }, async (req, reply) => {
    const domains = await DomainsService.getExpiringSoon(req.query.days)
    return reply.send(success(domains))
  })

  fastify.post('/', {
    preHandler: [fastify.authenticateAdmin],
    schema: { body: CreateDomainSchema, tags: ['Domains'], summary: 'Cadastrar domínio' },
  }, async (req, reply) => {
    const domain = await DomainsService.create(req.body)
    return reply.status(201).send(success(domain, 'Domínio cadastrado'))
  })

  fastify.patch('/:id', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ id: z.string() }),
      body: UpdateDomainSchema,
      tags: ['Domains'],
      summary: 'Atualizar domínio',
    },
  }, async (req, reply) => {
    const domain = await DomainsService.update(req.params.id, req.body)
    return reply.send(success(domain, 'Domínio atualizado'))
  })

  fastify.delete('/:id', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ id: z.string() }),
      tags: ['Domains'],
      summary: 'Remover domínio',
    },
  }, async (req, reply) => {
    await DomainsService.delete(req.params.id)
    return reply.send(success(null, 'Domínio removido'))
  })

  // POST /domains/admin/sync — sincroniza expiração/status com Hostinger
  fastify.post('/admin/sync', {
    preHandler: [fastify.authenticateAdmin],
    schema: { tags: ['Domains'], summary: 'Sincronizar domínios com Hostinger' },
  }, async (req, reply) => {
    const result = await DomainsService.syncFromHostinger()
    return reply.send(success(result, `${result.synced}/${result.total} domínios sincronizados`))
  })
}
