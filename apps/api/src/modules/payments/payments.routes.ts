import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { PaymentsService } from './payments.service.js'
import { CreateChargeSchema, InvoiceListQuerySchema, success } from '@zfxcloud/types'

export const paymentsRoutes: FastifyPluginAsyncZod = async (fastify) => {
  // GET /payments/summary — resumo financeiro do cliente
  fastify.get('/summary', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Payments'], summary: 'Resumo financeiro' },
  }, async (req, reply) => {
    const summary = await PaymentsService.summary(req.user.sub)
    return reply.send(success(summary))
  })

  // GET /payments/invoices — faturas do cliente autenticado
  fastify.get('/invoices', {
    preHandler: [fastify.authenticate],
    schema: { querystring: InvoiceListQuerySchema, tags: ['Payments'], summary: 'Minhas faturas' },
  }, async (req, reply) => {
    const result = await PaymentsService.listInvoices(req.query, req.user.sub)
    return reply.send(success(result))
  })

  // GET /payments/invoices/:id — detalhe de fatura
  fastify.get('/invoices/:id', {
    preHandler: [fastify.authenticate],
    schema: {
      params: z.object({ id: z.string() }),
      tags: ['Payments'],
      summary: 'Detalhes da fatura',
    },
  }, async (req, reply) => {
    const invoice = await PaymentsService.getInvoice(req.params.id, req.user.sub)
    return reply.send(success(invoice))
  })

  // POST /payments/charge — gerar cobrança para uma fatura
  fastify.post('/charge', {
    preHandler: [fastify.authenticate],
    schema: { body: CreateChargeSchema, tags: ['Payments'], summary: 'Gerar cobrança' },
  }, async (req, reply) => {
    const invoice = await PaymentsService.createCharge(req.body, req.user.sub)
    return reply.send(success(invoice, 'Cobrança gerada com sucesso'))
  })

  // POST /payments/webhook — receber eventos do InfinitePay
  fastify.post('/webhook', {
    schema: { tags: ['Payments'], summary: 'Webhook InfinitePay' },
    config: { rawBody: true },
  }, async (req, reply) => {
    const signature = req.headers['x-infinitepay-signature'] as string
    const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
    const result = await PaymentsService.handleWebhook(body, signature)
    return reply.send(result)
  })

  // ─── Admin ────────────────────────────────────────────────────────────────

  // GET /payments/admin/invoices — todas as faturas (admin)
  fastify.get('/admin/invoices', {
    preHandler: [fastify.authenticateAdmin],
    schema: {
      querystring: InvoiceListQuerySchema,
      tags: ['Payments'],
      summary: 'Todas as faturas (admin)',
    },
  }, async (req, reply) => {
    const result = await PaymentsService.listInvoices(req.query)
    return reply.send(success(result))
  })
}
