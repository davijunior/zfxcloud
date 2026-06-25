import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { AuthService } from './auth.service.js'
import { LoginSchema } from '@zfxcloud/types'
import { success } from '@zfxcloud/types'
import { env } from '../../lib/env.js'

const COOKIE_OPTS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
}

export const authRoutes: FastifyPluginAsyncZod = async (fastify) => {
  // POST /auth/login
  fastify.post('/login', {
    schema: {
      body: LoginSchema,
      tags: ['Auth'],
      summary: 'Autenticar usuário',
    },
  }, async (req, reply) => {
    const result = await AuthService.login(req.body, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    })

    reply.setCookie('access_token', result.accessToken, { ...COOKIE_OPTS, maxAge: 60 * 15 })
    reply.setCookie('refresh_token', result.refreshToken, { ...COOKIE_OPTS, maxAge: 60 * 60 * 24 * 7 })

    return reply.send(success(result.user, 'Login realizado com sucesso'))
  })

  // POST /auth/refresh
  fastify.post('/refresh', {
    schema: {
      tags: ['Auth'],
      summary: 'Renovar tokens de acesso',
    },
  }, async (req, reply) => {
    const refreshToken = req.cookies['refresh_token']
    if (!refreshToken) {
      return reply.status(401).send({ success: false, error: { code: 'UNAUTHORIZED', message: 'Refresh token ausente' } })
    }

    const tokens = await AuthService.refresh(refreshToken)

    reply.setCookie('access_token', tokens.accessToken, { ...COOKIE_OPTS, maxAge: 60 * 15 })
    reply.setCookie('refresh_token', tokens.refreshToken, { ...COOKIE_OPTS, maxAge: 60 * 60 * 24 * 7 })

    return reply.send(success({ message: 'Tokens renovados' }))
  })

  // POST /auth/logout
  fastify.post('/logout', {
    schema: {
      tags: ['Auth'],
      summary: 'Encerrar sessão',
    },
  }, async (req, reply) => {
    const refreshToken = req.cookies['refresh_token']
    if (refreshToken) await AuthService.logout(refreshToken)

    reply.clearCookie('access_token', { path: '/' })
    reply.clearCookie('refresh_token', { path: '/' })

    return reply.send(success(null, 'Sessão encerrada'))
  })

  // GET /auth/me
  fastify.get('/me', {
    preHandler: [fastify.authenticate],
    schema: {
      tags: ['Auth'],
      summary: 'Dados do usuário autenticado',
    },
  }, async (req, reply) => {
    const user = await AuthService.me(req.user.sub)
    return reply.send(success(user))
  })
}
