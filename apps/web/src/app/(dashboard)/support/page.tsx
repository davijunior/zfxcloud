'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchers, queryKeys } from '../../../lib/queries'
import { api } from '../../../lib/api'
import { Card, CardContent, DataTable, Badge, Button, StatCard, type Column } from '@zfxcloud/ui'
import { formatDate, formatDateTime } from '@zfxcloud/ui'
import { Plus, HeadphonesIcon, Clock, CheckCircle2, AlertCircle } from 'lucide-react'
import { NewTicketModal } from '../../../components/new-ticket-modal'

function statusBadge(status: string) {
  const map: Record<string, { variant: 'success' | 'warning' | 'danger' | 'secondary' | 'default'; label: string }> = {
    OPEN: { variant: 'default', label: 'Aberto' },
    IN_PROGRESS: { variant: 'warning', label: 'Em andamento' },
    WAITING_CLIENT: { variant: 'warning', label: 'Aguardando você' },
    RESOLVED: { variant: 'success', label: 'Resolvido' },
    CLOSED: { variant: 'secondary', label: 'Encerrado' },
  }
  const s = map[status] ?? { variant: 'secondary' as const, label: status }
  return <Badge variant={s.variant}>{s.label}</Badge>
}

function priorityBadge(priority: string) {
  const map: Record<string, { variant: 'danger' | 'warning' | 'secondary' | 'default'; label: string }> = {
    CRITICAL: { variant: 'danger', label: 'Crítica' },
    HIGH: { variant: 'warning', label: 'Alta' },
    MEDIUM: { variant: 'default', label: 'Média' },
    LOW: { variant: 'secondary', label: 'Baixa' },
  }
  const p = map[priority] ?? { variant: 'secondary' as const, label: priority }
  return <Badge variant={p.variant}>{p.label}</Badge>
}

export default function SupportPage() {
  const [page, setPage] = useState(1)
  const [showNewTicket, setShowNewTicket] = useState(false)

  const { data: stats } = useQuery({
    queryKey: ['support', 'stats'],
    queryFn: () => api.get<any>('/support/stats'),
  })

  const { data: ticketsData, isLoading } = useQuery({
    queryKey: queryKeys.tickets(page),
    queryFn: () => fetchers.tickets(page) as any,
  })

  const tickets: any[] = ticketsData?.items ?? []
  const pagination = ticketsData?.pagination

  const columns: Column<any>[] = [
    {
      key: 'subject',
      header: 'Assunto',
      cell: (row) => (
        <a href={`/support/${row.id}`} className="font-medium text-foreground hover:text-zfx-400 transition-colors">
          #{row.id.slice(-6).toUpperCase()} — {row.subject}
        </a>
      ),
    },
    {
      key: 'priority',
      header: 'Prioridade',
      cell: (row) => priorityBadge(row.priority),
    },
    {
      key: 'messages',
      header: 'Mensagens',
      cell: (row) => <span className="text-muted">{row.messageCount ?? 0}</span>,
    },
    {
      key: 'updatedAt',
      header: 'Última atualização',
      cell: (row) => <span className="text-muted text-xs">{formatDateTime(row.updatedAt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => statusBadge(row.status),
    },
  ]

  return (
    <div className="flex flex-col gap-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Suporte</h1>
          <p className="mt-1 text-sm text-muted">
            Gerencie seus chamados de suporte técnico
          </p>
        </div>
        <Button onClick={() => setShowNewTicket(true)}>
          <Plus className="h-4 w-4" />
          Novo Ticket
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard title="Abertos" value={stats?.open ?? 0} icon={<HeadphonesIcon className="h-5 w-5" />} />
        <StatCard title="Em andamento" value={stats?.inProgress ?? 0} icon={<Clock className="h-5 w-5" />} />
        <StatCard title="Resolvidos" value={stats?.resolved ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatCard
          title="Horas usadas"
          value={`${(stats?.totalHoursUsed ?? 0).toFixed(1)}h`}
          icon={<AlertCircle className="h-5 w-5" />}
        />
      </div>

      <DataTable
        columns={columns}
        data={tickets}
        keyExtractor={(r) => r.id}
        loading={isLoading}
        emptyMessage="Nenhum ticket aberto. Clique em 'Novo Ticket' para abrir um chamado."
      />

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={!pagination.hasPrev} onClick={() => setPage((p) => p - 1)}>
            Anterior
          </Button>
          <span className="text-sm text-muted">{pagination.page} / {pagination.totalPages}</span>
          <Button variant="outline" size="sm" disabled={!pagination.hasNext} onClick={() => setPage((p) => p + 1)}>
            Próxima
          </Button>
        </div>
      )}

      {showNewTicket && <NewTicketModal onClose={() => setShowNewTicket(false)} />}
    </div>
  )
}
