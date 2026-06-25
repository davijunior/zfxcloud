import Fastify from 'fastify'
import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import scalarPlugin from '@scalar/fastify-api-reference'
const apiReference = (scalarPlugin as any).default ?? scalarPlugin
import swagger from '@fastify/swagger'
import fp from 'fastify-plugin'

import { env } from './lib/env.js'
import { redis } from './lib/redis.js'
import { prisma } from './lib/db.js'
import { AppError } from './lib/errors.js'

import authPlugin from './plugins/auth.js'
import { authRoutes } from './modules/auth/auth.routes.js'
import { clientsRoutes } from './modules/clients/clients.routes.js'
import { paymentsRoutes } from './modules/payments/payments.routes.js'
import { hostingRoutes } from './modules/hosting/hosting.routes.js'
import { domainsRoutes } from './modules/domains/domains.routes.js'
import { supportRoutes } from './modules/support/support.routes.js'
import { servicesRoutes } from './modules/services/services.routes.js'
import { adminAccessRoutes } from './modules/admin-access/admin-access.routes.js'
import { hostingerSyncRoutes } from './modules/hostinger-sync/hostinger-sync.routes.js'

async function buildServer() {
  const fastify = Fastify({
    logger: {
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
      transport:
        env.NODE_ENV !== 'production'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
    },
  }).withTypeProvider<ZodTypeProvider>()

  // ─── Compilers Zod ────────────────────────────────────────────────────────
  fastify.setValidatorCompiler(validatorCompiler)
  fastify.setSerializerCompiler(serializerCompiler)

  // ─── Plugins core ─────────────────────────────────────────────────────────
  await fastify.register(cookie)

  await fastify.register(cors, {
    origin: env.API_CORS_ORIGINS.split(','),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })

  await fastify.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
    redis,
    keyGenerator: (req) => req.ip,
  })

  // ─── Swagger / Documentação ───────────────────────────────────────────────
  await fastify.register(swagger, {
    openapi: {
      openapi: '3.0.0',
      info: {
        title: 'ZFX Cloud API',
        description: 'API do painel de monitoramento ZFX Cloud',
        version: '1.0.0',
      },
      servers: [{ url: `http://localhost:${env.API_PORT}`, description: 'Development' }],
      components: {
        securitySchemes: {
          cookieAuth: {
            type: 'apiKey',
            in: 'cookie',
            name: 'access_token',
          },
        },
      },
    },
  })

  await fastify.register(apiReference, {
    routePrefix: '/docs',
    configuration: { spec: { url: '/documentation/json' } },
  })

  // ─── Auth Plugin ──────────────────────────────────────────────────────────
  await fastify.register(authPlugin)

  // ─── Error Handler ────────────────────────────────────────────────────────
  fastify.setErrorHandler((error, req, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        success: false,
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      })
    }

    // Erros de validação Zod
    if (error.validation) {
      return reply.status(422).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Dados inválidos',
          details: error.validation,
        },
      })
    }

    fastify.log.error(error)
    return reply.status(500).send({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor' },
    })
  })

  // ─── Rotas ────────────────────────────────────────────────────────────────
  const API_PREFIX = '/api/v1'

  await fastify.register(authRoutes, { prefix: `${API_PREFIX}/auth` })
  await fastify.register(clientsRoutes, { prefix: `${API_PREFIX}/clients` })
  await fastify.register(paymentsRoutes, { prefix: `${API_PREFIX}/payments` })
  await fastify.register(hostingRoutes, { prefix: `${API_PREFIX}/hosting` })
  await fastify.register(domainsRoutes, { prefix: `${API_PREFIX}/domains` })
  await fastify.register(supportRoutes, { prefix: `${API_PREFIX}/support` })
  await fastify.register(servicesRoutes, { prefix: `${API_PREFIX}/services` })
  await fastify.register(adminAccessRoutes, { prefix: `${API_PREFIX}/admin-access` })
  await fastify.register(hostingerSyncRoutes, { prefix: `${API_PREFIX}/hostinger-sync` })

  // Health check
  fastify.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  }))

  return fastify
}

// ─── Bootstrap ────────────────────────────────────────────────────────────

async function main() {
  const server = await buildServer()

  // Conecta Redis e verifica DB
  await redis.connect()
  await prisma.$connect()

  server.log.info('✅ Database conectado')
  server.log.info('✅ Redis conectado')

  await server.listen({ port: env.API_PORT, host: env.API_HOST })

  const gracefulShutdown = async (signal: string) => {
    server.log.info(`${signal} recebido — encerrando servidor...`)
    await server.close()
    await prisma.$disconnect()
    await redis.quit()
    process.exit(0)
  }

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
  process.on('SIGINT', () => gracefulShutdown('SIGINT'))
}

main().catch((err) => {
  console.error('❌ Falha ao iniciar servidor:', err)
  process.exit(1)
})
