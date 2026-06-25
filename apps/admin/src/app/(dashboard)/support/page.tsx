'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { DataTable, Badge, Button, type Column } from '@zfxcloud/ui'
import { formatDateTime } from '@zfxcloud/ui'

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Aberto', IN_PROGRESS: 'Em andamento',
  WAITING_CLIENT: 'Aguardando cliente', RESOLVED: 'Resolvido', CLOSED: 'Encerrado',
}

export default function AdminSupportPage() {
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string | undefined>()

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'support', page, statusFilter],
    queryFn: () => api.get<any>(`/support/tickets?page=${page}${statusFilter ? `&status=${statusFilter}` : ''}`),
  })

  const tickets: any[] = data?.items ?? []
  const pagination = data?.pagination

  const columns: Column<any>[] = [
    {
      key: 'subject',
      header: 'Assunto',
      cell: (row) => (
        <a href={`/support/${row.id}`} className="font-medium hover:text-zfx-400 transition-colors">
          #{row.id.slice(-6).toUpperCase()} — {row.subject}
        </a>
      ),
    },
    {
      key: 'client',
      header: 'Cliente',
      cell: (row) => <span className="text-sm text-muted">{row.user?.name ?? '—'}</span>,
    },
    {
      key: 'priority',
      header: 'Prioridade',
      cell: (row) => (
        <Badge variant={row.priority === 'CRITICAL' ? 'danger' : row.priority === 'HIGH' ? 'warning' : 'secondary'}>
          {row.priority === 'CRITICAL' ? 'Crítica' : row.priority === 'HIGH' ? 'Alta' : row.priority === 'MEDIUM' ? 'Média' : 'Baixa'}
        </Badge>
      ),
    },
    {
      key: 'messages',
      header: 'Msgs',
      cell: (row) => <span className="text-muted">{row.messageCount ?? 0}</span>,
    },
    {
      key: 'updatedAt',
      header: 'Atualizado',
      cell: (row) => <span className="text-xs text-muted">{formatDateTime(row.updatedAt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => (
        <Badge variant={
          row.status === 'OPEN' ? 'default'
            : row.status === 'IN_PROGRESS' || row.status === 'WAITING_CLIENT' ? 'warning'
            : row.status === 'RESOLVED' ? 'success'
            : 'secondary'
        }>
          {STATUS_LABELS[row.status] ?? row.status}
        </Badge>
      ),
    },
  ]

  const filterOptions = [
    { value: undefined, label: 'Todos' },
    { value: 'OPEN', label: 'Abertos' },
    { value: 'IN_PROGRESS', label: 'Em andamento' },
    { value: 'WAITING_CLIENT', label: 'Aguardando cliente' },
    { value: 'RESOLVED', label: 'Resolvidos' },
  ]

  return (
    <div className="flex flex-col gap-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Suporte</h1>
        <p className="mt-1 text-sm text-muted">Todos os tickets de suporte</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {filterOptions.map(({ value, label }) => (
          <button
            key={String(value)}
            onClick={() => { setStatusFilter(value); setPage(1) }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
              statusFilter === value
                ? 'bg-zfx-500 text-white'
                : 'bg-surface-2 text-muted hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={tickets}
        keyExtractor={(r) => r.id}
        loading={isLoading}
        emptyMessage="Nenhum ticket encontrado"
      />

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={!pagination.hasPrev} onClick={() => setPage(p => p - 1)}>Anterior</Button>
          <span className="text-sm text-muted">{pagination.page} / {pagination.totalPages}</span>
          <Button variant="outline" size="sm" disabled={!pagination.hasNext} onClick={() => setPage(p => p + 1)}>Próxima</Button>
        </div>
      )}
    </div>
  )
}
