'use client'

import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import { api } from '../../../../lib/api'
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from '@zfxcloud/ui'
import { formatDateTime, getInitials, cn } from '@zfxcloud/ui'
import { ArrowLeft, Send } from 'lucide-react'

export default function TicketPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const [reply, setReply] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const { data: ticket, isLoading } = useQuery({
    queryKey: ['support', 'ticket', id],
    queryFn: () => api.get<any>(`/support/tickets/${id}`),
    refetchInterval: 30_000,
  })

  const replyMutation = useMutation({
    mutationFn: (body: string) => api.post(`/support/tickets/${id}/reply`, { body }),
    onSuccess: () => {
      setReply('')
      qc.invalidateQueries({ queryKey: ['support', 'ticket', id] })
    },
  })

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [ticket?.messages])

  if (isLoading) return <div className="h-96 animate-pulse rounded-xl bg-surface-1" />
  if (!ticket) return null

  const statusMap: Record<string, string> = {
    OPEN: 'Aberto', IN_PROGRESS: 'Em andamento',
    WAITING_CLIENT: 'Aguardando você', RESOLVED: 'Resolvido', CLOSED: 'Encerrado',
  }

  const canReply = ticket.status !== 'CLOSED' && ticket.status !== 'RESOLVED'

  return (
    <div className="flex flex-col gap-6 animate-fade-in max-w-3xl">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-sm text-muted hover:text-foreground transition-colors w-fit"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para Suporte
      </button>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-muted mb-1">#{id.slice(-8).toUpperCase()}</p>
              <CardTitle className="text-base">{ticket.subject}</CardTitle>
              <p className="text-xs text-muted mt-1">Aberto em {formatDateTime(ticket.createdAt)}</p>
            </div>
            <Badge
              variant={
                ticket.status === 'OPEN' ? 'default'
                  : ticket.status === 'IN_PROGRESS' || ticket.status === 'WAITING_CLIENT' ? 'warning'
                  : ticket.status === 'RESOLVED' ? 'success'
                  : 'secondary'
              }
            >
              {statusMap[ticket.status] ?? ticket.status}
            </Badge>
          </div>
        </CardHeader>

        {/* Mensagens */}
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 max-h-[480px] overflow-y-auto pr-1">
            {ticket.messages?.map((msg: any) => {
              const isMe = msg.authorRole === 'CLIENT'
              return (
                <div key={msg.id} className={cn('flex gap-3', isMe ? 'flex-row-reverse' : 'flex-row')}>
                  <div className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                    isMe ? 'bg-zfx-500/20 text-zfx-400' : 'bg-surface-3 text-muted',
                  )}>
                    {isMe ? 'EU' : 'ZFX'}
                  </div>
                  <div className={cn(
                    'max-w-[75%] rounded-2xl px-4 py-3 text-sm',
                    isMe
                      ? 'rounded-tr-sm bg-zfx-500/15 text-foreground'
                      : 'rounded-tl-sm bg-surface-2 text-foreground',
                  )}>
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.body}</p>
                    <p className={cn('mt-1.5 text-xs', isMe ? 'text-zfx-400/60 text-right' : 'text-muted')}>
                      {formatDateTime(msg.createdAt)}
                    </p>
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>

          {/* Campo de resposta */}
          {canReply ? (
            <form
              onSubmit={(e) => { e.preventDefault(); if (reply.trim()) replyMutation.mutate(reply.trim()) }}
              className="flex gap-3 pt-4 border-t border-border"
            >
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Digite sua resposta..."
                rows={3}
                className="flex-1 resize-none rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zfx-500"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault()
                    if (reply.trim()) replyMutation.mutate(reply.trim())
                  }
                }}
              />
              <Button
                type="submit"
                size="icon"
                loading={replyMutation.isPending}
                disabled={!reply.trim()}
                className="self-end h-11 w-11"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <div className="rounded-lg bg-surface-2 px-4 py-3 text-sm text-muted text-center pt-4 border-t border-border">
              Este ticket foi {ticket.status === 'RESOLVED' ? 'resolvido' : 'encerrado'}.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
