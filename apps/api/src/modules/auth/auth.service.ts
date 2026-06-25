import { prisma } from '../../lib/db.js'
import { hashPassword, verifyPassword } from '../../lib/password.js'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../lib/jwt.js'
import { Errors } from '../../lib/errors.js'
import { redis } from '../../lib/redis.js'
import type { LoginInput, RegisterInput } from '@zfxcloud/types'

export const AuthService = {
  async login(input: LoginInput, meta: { userAgent?: string; ipAddress?: string }) {
    const user = await prisma.user.findUnique({ where: { email: input.email } })

    if (!user || !verifyPassword(input.password, user.passwordHash)) {
      throw Errors.INVALID_CREDENTIALS()
    }

    if (!user.isActive) throw Errors.ACCOUNT_INACTIVE()

    const [accessToken, refreshToken] = await Promise.all([
      signAccessToken({ sub: user.id, email: user.email, role: user.role }),
      signRefreshToken(user.id),
    ])

    // Persiste refresh token no banco
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt,
        userAgent: meta.userAgent,
        ipAddress: meta.ipAddress,
      },
    })

    // Atualiza lastLoginAt
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    }
  },

  async refresh(refreshToken: string) {
    const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } })

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw Errors.UNAUTHORIZED()
    }

    // Verifica assinatura do token
    const { sub } = await verifyRefreshToken(refreshToken).catch(() => {
      throw Errors.UNAUTHORIZED()
    })

    const user = await prisma.user.findUnique({ where: { id: sub } })
    if (!user || !user.isActive) throw Errors.UNAUTHORIZED()

    // Rotaciona tokens — invalida o antigo, gera novo par
    const [newAccessToken, newRefreshToken] = await Promise.all([
      signAccessToken({ sub: user.id, email: user.email, role: user.role }),
      signRefreshToken(user.id),
    ])

    await prisma.$transaction([
      prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
      }),
      prisma.refreshToken.create({
        data: {
          token: newRefreshToken,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      }),
    ])

    return { accessToken: newAccessToken, refreshToken: newRefreshToken }
  },

  async logout(refreshToken: string) {
    await prisma.refreshToken
      .update({
        where: { token: refreshToken },
        data: { revokedAt: new Date() },
      })
      .catch(() => {
        // Token não encontrado — silencioso
      })
  },

  async me(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        document: true,
        role: true,
        avatarUrl: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        subscription: {
          include: { plan: true },
        },
      },
    })

    if (!user) throw Errors.NOT_FOUND('Usuário')
    return user
  },
}
