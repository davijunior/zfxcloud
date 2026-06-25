'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Input } from '@zfxcloud/ui'
import { api, ApiError } from '../../../lib/api'
import { ShieldCheck, Eye, EyeOff } from 'lucide-react'

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const user = await api.post<any>('/auth/login', { email, password })
      if (user.role !== 'ADMIN') {
        setError('Acesso restrito a administradores.')
        return
      }
      router.replace('/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao autenticar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(99,102,241,0.10),transparent)]" />
      <div className="relative w-full max-w-sm animate-fade-in">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zfx-500/20 ring-1 ring-zfx-500/30">
            <ShieldCheck className="h-6 w-6 text-zfx-400" />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-bold text-foreground">ZFX Admin</h1>
            <p className="text-sm text-muted">Acesso restrito</p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface-1 p-8 shadow-DEFAULT">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            <div className="relative">
              <Input
                label="Senha"
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button type="button" onClick={() => setShowPwd(v => !v)}
                className="absolute right-3 top-8 text-muted hover:text-foreground" tabIndex={-1}>
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            )}
            <Button type="submit" loading={loading} className="mt-1 w-full">Entrar</Button>
          </form>
        </div>
      </div>
    </div>
  )
}
