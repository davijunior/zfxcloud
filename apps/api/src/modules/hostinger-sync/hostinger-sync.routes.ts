import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { HostingerSyncService } from './hostinger-sync.service.js'
import { success } from '@zfxcloud/types'

export const hostingerSyncRoutes: FastifyPluginAsyncZod = async (fastify) => {
  // GET /hostinger-sync/preview — sites novos na Hostinger ainda sem cliente no ZFX
  fastify.get('/preview', {
    preHandler: [fastify.authenticateMainAdmin],
    schema: { tags: ['HostingerSync'], summary: 'Preview de novos sites na Hostinger' },
  }, async (req, reply) => {
    const newSites = await HostingerSyncService.previewNew()
    return reply.send(success(newSites))
  })

  // POST /hostinger-sync/import — importa novos sites como clientes pending
  fastify.post('/import', {
    preHandler: [fastify.authenticateMainAdmin],
    schema: {
      body: z.object({
        domains: z.array(z.string()).optional(), // vazio = importa todos
      }),
      tags: ['HostingerSync'],
      summary: 'Importar novos sites como clientes (pendingInvite)',
    },
  }, async (req, reply) => {
    const result = await HostingerSyncService.importNew(req.body.domains)
    return reply.send(success(result, `${result.imported} cliente(s) importado(s)`))
  })

  // POST /hostinger-sync/full — sync completo (import + status hosting + domínios)
  fastify.post('/full', {
    preHandler: [fastify.authenticateAdmin],
    schema: { tags: ['HostingerSync'], summary: 'Sincronização completa com Hostinger' },
  }, async (req, reply) => {
    const result = await HostingerSyncService.fullSync()
    return reply.send(success(result, 'Sincronização concluída'))
  })

  // POST /hostinger-sync/activate/:userId — ativa cliente importado e envia acesso
  fastify.post('/activate/:userId', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      params: z.object({ userId: z.string() }),
      body: z.object({
        email: z.string().email(),
        name: z.string().min(2),
        password: z.string().min(8),
      }),
      tags: ['HostingerSync'],
      summary: 'Ativar cliente importado com e-mail e senha reais',
    },
  }, async (req, reply) => {
    const user = await HostingerSyncService.activateClient(
      req.params.userId,
      req.body.email,
      req.body.name,
      req.body.password,
    )
    return reply.send(success(user, 'Cliente ativado — pode enviar o acesso agora'))
  })
}
