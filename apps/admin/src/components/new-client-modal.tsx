'use client'

import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api, ApiError } from '../lib/api'
import { Button, Input } from '@zfxcloud/ui'
import { X } from 'lucide-react'

interface NewClientModalProps {
  onClose: () => void
}

export function NewClientModal({ onClose }: NewClientModalProps) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', planSlug: 'monthly' })
  const [error, setError] = useState<string | null>(null)

  const { data: plansRes } = useQuery({
    queryKey: ['plans'],
    queryFn: () => api.get<any[]>('/payments/plans').catch(() => []),
  })

  const plans: any[] = (plansRes as any)?.items ?? plansRes ?? []

  const mutation = useMutation({
    mutationFn: () => api.post('/clients', form),
    onSuccess: onClose,
    onError: (err: any) => setError(err instanceof ApiError ? err.message : 'Erro ao criar cliente'),
  })

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface-1 p-6 shadow-DEFAULT animate-slide-up">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Novo Cliente</h2>
          <button onClick={onClose} className="text-muted hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate() }} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nome completo" value={form.name} onChange={set('name')} required minLength={2} />
            <Input label="E-mail" type="email" value={form.email} onChange={set('email')} required />
          </div>
          <Input label="Telefone" value={form.phone} onChange={set('phone')} placeholder="(11) 99999-9999" />
          <Input label="Senha inicial" type="password" value={form.password} onChange={set('password')} required minLength={8} />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Plano</label>
            <select
              value={form.planSlug}
              onChange={set('planSlug')}
              className="h-10 w-full rounded-lg border border-border bg-surface-2 px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zfx-500"
            >
              <option value="monthly">Mensal — R$ 39,99</option>
              <option value="semester">Semestral — R$ 214,99</option>
              <option value="annual">Anual — R$ 406,99</option>
            </select>
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={mutation.isPending}>Criar Cliente</Button>
          </div>
        </form>
      </div>
    </div>
  )
}
