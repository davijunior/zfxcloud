import { api } from './api'
import type { TokenPayload } from '@zfxcloud/types'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: 'CLIENT' | 'ADMIN'
  avatarUrl: string | null
}

export async function getMe(): Promise<AuthUser> {
  return api.get<AuthUser>('/auth/me')
}

export async function login(email: string, password: string): Promise<AuthUser> {
  return api.post<AuthUser>('/auth/login', { email, password })
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout')
}

export async function refreshTokens(): Promise<void> {
  await api.post('/auth/refresh')
}
