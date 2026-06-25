import type { FastifyPluginAsync, FastifyRequest } from 'fastify'
import fp from 'fastify-plugin'
import { verifyAccessToken } from '../lib/jwt.js'
import { Errors } from '../lib/errors.js'
import type { TokenPayload } from '@zfxcloud/types'

declare module 'fastify' {
  interface FastifyRequest {
    user: TokenPayload
  }
  interface FastifyInstance {
    authenticate: (req: FastifyRequest) => Promise<void>
    authenticateAdmin: (req: FastifyRequest) => Promise<void>
    authenticateMainAdmin: (req: FastifyRequest) => Promise<void>
  }
}

async function extractAndVerify(req: FastifyRequest): Promise<TokenPayload> {
  const token =
    req.cookies['access_token'] ??
    req.headers.authorization?.replace('Bearer ', '')

  if (!token) throw Errors.UNAUTHORIZED()

  try {
    return await verifyAccessToken(token)
  } catch {
    throw Errors.UNAUTHORIZED()
  }
}

const authPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.decorateRequest('user', null)

  // Qualquer usuário autenticado (CLIENT, ADMIN, MAIN_ADMIN)
  fastify.decorate('authenticate', async (req: FastifyRequest) => {
    req.user = await extractAndVerify(req)
  })

  // Sub_admin OU main_admin — ambos têm acesso ao painel admin
  fastify.decorate('authenticateAdmin', async (req: FastifyRequest) => {
    req.user = await extractAndVerify(req)
    if (req.user.role !== 'ADMIN' && req.user.role !== 'MAIN_ADMIN') {
      throw Errors.FORBIDDEN()
    }
  })

  // Somente main_admin — configurações globais, atribuição de sub_admins, catálogo de serviços
  fastify.decorate('authenticateMainAdmin', async (req: FastifyRequest) => {
    req.user = await extractAndVerify(req)
    if (req.user.role !== 'MAIN_ADMIN') throw Errors.FORBIDDEN()
  })
}

export default fp(authPlugin, { name: 'auth' })
