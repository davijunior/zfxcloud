'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { Button, Input } from '@zfxcloud/ui'
import { X } from 'lucide-react'

interface NewTicketModalProps {
  onClose: () => void
}

const priorities = [
  { value: 'LOW', label: 'Baixa' },
  { value: 'MEDIUM', label: 'Média' },
  { value: 'HIGH', label: 'Alta' },
  { value: 'CRITICAL', label: 'Crítica' },
]

export function NewTicketModal({ onClose }: NewTicketModalProps) {
  const qc = useQueryClient()
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [priority, setPriority] = useState('MEDIUM')
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () => api.post('/support/tickets', { subject, body, priority }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['support'] })
      onClose()
    },
    onError: (err: any) => {
      setError(err.message ?? 'Erro ao abrir ticket')
    },
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface-1 p-6 shadow-DEFAULT animate-slide-up">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Abrir Novo Ticket</h2>
          <button onClick={onClose} className="text-muted hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); mutation.mutate() }}
          className="flex flex-col gap-4"
        >
          <Input
            label="Assunto"
            placeholder="Descreva brevemente o problema"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            minLength={5}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Prioridade</label>
            <div className="flex gap-2">
              {priorities.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPriority(value)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-xs font-medium transition-all ${
                    priority === value
                      ? 'border-zfx-500 bg-zfx-500/10 text-zfx-400'
                      : 'border-border bg-surface-2 text-muted hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Descrição</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Descreva detalhadamente o problema ou solicitação..."
              rows={5}
              required
              minLength={20}
              className="resize-none rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zfx-500"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              Abrir Ticket
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
