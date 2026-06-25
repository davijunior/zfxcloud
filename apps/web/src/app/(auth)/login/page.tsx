'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@zfxcloud/ui'
import { Input } from '@zfxcloud/ui'
import { login } from '../../../lib/auth'
import { ApiError } from '../../../lib/api'
import { Eye, EyeOff, Cloud } from 'lucide-react'
import type { Metadata } from 'next'

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect') ?? '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await login(email, password)
      router.replace(redirect)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Erro ao conectar. Tente novamente.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      {/* Gradiente sutil de fundo */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(99,102,241,0.12),transparent)]" />

      <div className="relative w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="mb-10 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zfx-500/20 ring-1 ring-zfx-500/30">
            <Cloud className="h-6 w-6 text-zfx-400" />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-bold text-foreground">ZFX Cloud</h1>
            <p className="text-sm text-muted">Painel do Cliente</p>
          </div>
        </div>

        {/* Card de login */}
        <div className="rounded-2xl border border-border bg-surface-1 p-8 shadow-DEFAULT">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-foreground">Entrar na sua conta</h2>
            <p className="mt-1 text-sm text-muted">
              Acesse seu painel de controle ZFX Cloud
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="E-mail"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              autoFocus
            />

            <div className="relative">
              <Input
                label="Senha"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-8 text-muted hover:text-foreground transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} className="mt-2 w-full">
              Entrar
            </Button>
          </form>

          <div className="mt-6 text-center">
            <a href="/forgot-password" className="text-sm text-muted hover:text-zfx-400 transition-colors">
              Esqueceu sua senha?
            </a>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-muted">
          © {new Date().getFullYear()} ZFX Software. Todos os direitos reservados.
        </p>
      </div>
    </div>
  )
}
