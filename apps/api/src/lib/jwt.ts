import { SignJWT, jwtVerify, type JWTPayload } from 'jose'
import { env } from './env.js'
import type { TokenPayload } from '@zfxcloud/types'

const accessSecret = new TextEncoder().encode(env.JWT_SECRET)
const refreshSecret = new TextEncoder().encode(env.JWT_REFRESH_SECRET)

function parseDuration(duration: string): number {
  const units: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  }
  const match = duration.match(/^(\d+)([smhd])$/)
  if (!match || !match[1] || !match[2]) throw new Error(`Duração inválida: ${duration}`)
  const unit = units[match[2]]
  if (!unit) throw new Error(`Unidade inválida: ${match[2]}`)
  return parseInt(match[1]) * unit
}

export async function signAccessToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${parseDuration(env.JWT_EXPIRES_IN)}s`)
    .sign(accessSecret)
}

export async function signRefreshToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${parseDuration(env.JWT_REFRESH_EXPIRES_IN)}s`)
    .sign(refreshSecret)
}

export async function verifyAccessToken(token: string): Promise<TokenPayload & JWTPayload> {
  const { payload } = await jwtVerify(token, accessSecret)
  return payload as TokenPayload & JWTPayload
}

export async function verifyRefreshToken(token: string): Promise<{ sub: string }> {
  const { payload } = await jwtVerify(token, refreshSecret)
  if (!payload.sub) throw new Error('Refresh token inválido')
  return { sub: payload.sub }
}
