'use client'

import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import { api } from '../../../../lib/api'
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from '@zfxcloud/ui'
import { formatDateTime, cn } from '@zfxcloud/ui'
import { ArrowLeft, Send, Clock } from 'lucide-react'

const STATUS_OPTS = [
  { value: 'OPEN', label: 'Aberto' },
  { value: 'IN_PROGRESS', label: 'Em andamento' },
  { value: 'WAITING_CLIENT', label: 'Aguardando cliente' },
  { value: 'RESOLVED', label: 'Resolvido' },
  { value: 'CLOSED', label: 'Encerrar' },
]

export default function AdminTicketPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const [reply, setReply] = useState('')
  const [isInternal, setIsInternal] = useState(false)
  const [hours, setHours] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const { data: ticket } = useQuery({
    queryKey: ['admin', 'ticket', id],
    queryFn: () => api.get<any>(`/support/tickets/${id}`),
    refetchInterval: 30_000,
  })

  const replyMutation = useMutation({
    mutationFn: () => api.post(`/support/tickets/${id}/reply`, { body: reply, isInternal }),
    onSuccess: () => { setReply(''); qc.invalidateQueries({ queryKey: ['admin', 'ticket', id] }) },
  })

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.patch(`/support/tickets/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'ticket', id] }),
  })

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [ticket?.messages])

  if (!ticket) return <div className="h-96 animate-pulse rounded-xl bg-surface-1" />

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <button onClick={() => router.back()} className="flex items-center gap-2 text-sm text-muted hover:text-foreground w-fit">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Conversa */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-muted">#{id.slice(-8).toUpperCase()}</p>
                  <CardTitle className="text-base mt-0.5">{ticket.subject}</CardTitle>
                  <p className="text-xs text-muted mt-1">{ticket.user?.name} · {ticket.user?.email}</p>
                </div>
                <Badge variant={ticket.status === 'RESOLVED' ? 'success' : ticket.status === 'CLOSED' ? 'secondary' : 'warning'}>
                  {STATUS_OPTS.find(s => s.value === ticket.status)?.label ?? ticket.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 max-h-[500px] overflow-y-auto pr-1">
                {ticket.messages?.map((msg: any) => {
                  const isAdmin = msg.authorRole === 'ADMIN'
                  return (
                    <div key={msg.id} className={cn('flex gap-3', isAdmin ? 'flex-row-reverse' : 'flex-row')}>
                      <div className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                        isAdmin ? 'bg-zfx-500/20 text-zfx-400' : 'bg-surface-3 text-muted',
                      )}>
                        {isAdmin ? 'ZFX' : msg.authorRole === 'CLIENT' ? 'CLI' : 'ADM'}
                      </div>
                      <div className={cn(
                        'max-w-[80%] rounded-2xl px-4 py-3 text-sm',
                        isAdmin
                          ? cn('rounded-tr-sm text-foreground', msg.isInternal ? 'bg-yellow-500/10 border border-yellow-500/20' : 'bg-zfx-500/15')
                          : 'rounded-tl-sm bg-surface-2 text-foreground',
                      )}>
                        {msg.isInternal && (
                          <p className="mb-1 text-xs font-semibold text-yellow-400">Nota interna</p>
                        )}
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.body}</p>
                        <p className={cn('mt-1.5 text-xs', isAdmin ? 'text-zfx-400/60 text-right' : 'text-muted')}>
                          {formatDateTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  )
                })}
                <div ref={bottomRef} />
              </div>

              {ticket.status !== 'CLOSED' && (
                <form
                  onSubmit={(e) => { e.preventDefault(); if (reply.trim()) replyMutation.mutate() }}
                  className="flex flex-col gap-3 pt-4 border-t border-border"
                >
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm text-muted cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isInternal}
                        onChange={e => setIsInternal(e.target.checked)}
                        className="rounded border-border bg-surface-2"
                      />
                      Nota interna (não visível ao cliente)
                    </label>
                  </div>
                  <div className="flex gap-3">
                    <textarea
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      placeholder={isInternal ? 'Nota interna...' : 'Responder ao cliente...'}
                      rows={3}
                      className={cn(
                        'flex-1 resize-none rounded-xl border bg-surface-2 px-4 py-3 text-sm text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zfx-500',
                        isInternal ? 'border-yellow-500/30' : 'border-border',
                      )}
                    />
                    <Button type="submit" size="icon" loading={replyMutation.isPending} disabled={!reply.trim()} className="self-end h-11 w-11">
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Painel de controle */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Gerenciar Ticket</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted">Status</label>
                <select
                  value={ticket.status}
                  onChange={(e) => updateMutation.mutate({ status: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-surface-2 px-3 text-sm text-foreground focus-visible:outline-none"
                >
                  {STATUS_OPTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted">Prioridade</label>
                <select
                  value={ticket.priority}
                  onChange={(e) => updateMutation.mutate({ priority: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-surface-2 px-3 text-sm text-foreground focus-visible:outline-none"
                >
                  <option value="LOW">Baixa</option>
                  <option value="MEDIUM">Média</option>
                  <option value="HIGH">Alta</option>
                  <option value="CRITICAL">Crítica</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> Horas utilizadas
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.25"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    placeholder={String(ticket.hoursUsed)}
                    className="flex-1 h-9 rounded-lg border border-border bg-surface-2 px-3 text-sm text-foreground focus-visible:outline-none"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => { if (hours) updateMutation.mutate({ hoursUsed: parseFloat(hours) }) }}
                  >
                    Salvar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">Informações</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              {[
                { label: 'Aberto em', value: formatDateTime(ticket.createdAt) },
                { label: 'Atualizado', value: formatDateTime(ticket.updatedAt) },
                { label: 'Horas usadas', value: `${ticket.hoursUsed}h` },
                { label: 'Mensagens', value: ticket.messages?.length ?? 0 },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <span className="text-muted">{label}</span>
                  <span className="text-foreground">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
