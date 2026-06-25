'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { DataTable, Badge, Button, Input, type Column } from '@zfxcloud/ui'
import { formatDate } from '@zfxcloud/ui'
import { Plus, Search } from 'lucide-react'
import { NewClientModal } from '../../../components/new-client-modal'

export default function ClientsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'clients', page, debouncedSearch],
    queryFn: () => api.get<any>(`/clients?page=${page}&limit=20${debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ''}`),
  })

  const clients: any[] = data?.items ?? []
  const pagination = data?.pagination

  function handleSearch(v: string) {
    setSearch(v)
    clearTimeout((window as any).__searchTimeout)
    ;(window as any).__searchTimeout = setTimeout(() => {
      setDebouncedSearch(v)
      setPage(1)
    }, 400)
  }

  const columns: Column<any>[] = [
    {
      key: 'name',
      header: 'Nome',
      cell: (row) => (
        <a href={`/clients/${row.id}`} className="font-medium hover:text-zfx-400 transition-colors">
          {row.name}
        </a>
      ),
    },
    {
      key: 'email',
      header: 'E-mail',
      cell: (row) => <span className="text-muted text-sm">{row.email}</span>,
    },
    {
      key: 'plan',
      header: 'Plano',
      cell: (row) => (
        <span className="text-sm">{row.subscription?.plan?.name ?? <span className="text-muted">—</span>}</span>
      ),
    },
    {
      key: 'subStatus',
      header: 'Assinatura',
      cell: (row) => {
        const s = row.subscription?.status
        if (!s) return <span className="text-muted text-sm">Sem plano</span>
        return (
          <Badge variant={s === 'ACTIVE' ? 'success' : s === 'SUSPENDED' ? 'danger' : 'secondary'}>
            {s === 'ACTIVE' ? 'Ativa' : s === 'SUSPENDED' ? 'Suspensa' : s === 'CANCELLED' ? 'Cancelada' : 'Expirada'}
          </Badge>
        )
      },
    },
    {
      key: 'endDate',
      header: 'Vence em',
      cell: (row) => (
        <span className="text-muted text-xs">
          {row.subscription?.endDate ? formatDate(row.subscription.endDate) : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Conta',
      cell: (row) => (
        <Badge variant={row.isActive ? 'success' : 'danger'}>
          {row.isActive ? 'Ativa' : 'Inativa'}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: 'Desde',
      cell: (row) => <span className="text-muted text-xs">{formatDate(row.createdAt)}</span>,
    },
  ]

  return (
    <div className="flex flex-col gap-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Clientes</h1>
          <p className="mt-1 text-sm text-muted">
            {pagination ? `${pagination.total} cliente(s) cadastrado(s)` : 'Gerenciamento de clientes'}
          </p>
        </div>
        <Button onClick={() => setShowNew(true)}>
          <Plus className="h-4 w-4" />
          Novo Cliente
        </Button>
      </div>

      {/* Busca */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Buscar por nome ou e-mail..."
          className="w-full rounded-lg border border-border bg-surface-2 py-2.5 pl-9 pr-4 text-sm text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zfx-500"
        />
      </div>

      <DataTable
        columns={columns}
        data={clients}
        keyExtractor={(r) => r.id}
        loading={isLoading}
        emptyMessage="Nenhum cliente encontrado"
      />

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={!pagination.hasPrev} onClick={() => setPage(p => p - 1)}>
            Anterior
          </Button>
          <span className="text-sm text-muted">{pagination.page} / {pagination.totalPages}</span>
          <Button variant="outline" size="sm" disabled={!pagination.hasNext} onClick={() => setPage(p => p + 1)}>
            Próxima
          </Button>
        </div>
      )}

      {showNew && <NewClientModal onClose={() => { setShowNew(false); refetch() }} />}
    </div>
  )
}
