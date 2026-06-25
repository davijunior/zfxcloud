'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchers, queryKeys } from '../../../lib/queries'
import { Card, CardContent, DataTable, Badge, type Column } from '@zfxcloud/ui'
import { formatDate, daysUntil } from '@zfxcloud/ui'
import { Globe, ShieldCheck, RefreshCw } from 'lucide-react'

function statusBadge(status: string) {
  const map: Record<string, { variant: 'success' | 'warning' | 'danger' | 'secondary'; label: string }> = {
    ACTIVE: { variant: 'success', label: 'Ativo' },
    EXPIRING_SOON: { variant: 'warning', label: 'Vencendo em breve' },
    EXPIRED: { variant: 'danger', label: 'Expirado' },
    TRANSFERRING: { variant: 'secondary', label: 'Em transferência' },
  }
  const s = map[status] ?? { variant: 'secondary' as const, label: status }
  return <Badge variant={s.variant}>{s.label}</Badge>
}

export default function DomainsPage() {
  const { data: domains, isLoading } = useQuery({
    queryKey: queryKeys.domains,
    queryFn: () => fetchers.domains() as any,
  })

  const list: any[] = domains ?? []

  const columns: Column<any>[] = [
    {
      key: 'name',
      header: 'Domínio',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Globe className="h-3.5 w-3.5 text-muted" />
          <span className="font-mono text-sm">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'registrar',
      header: 'Registrador',
      cell: (row) => <span className="text-muted">{row.registrar ?? '—'}</span>,
    },
    {
      key: 'expiresAt',
      header: 'Vencimento',
      cell: (row) => {
        if (!row.expiresAt) return <span className="text-muted">—</span>
        const days = daysUntil(row.expiresAt)
        return (
          <div className="flex flex-col">
            <span className="text-sm">{formatDate(row.expiresAt)}</span>
            {days <= 30 && days > 0 && (
              <span className="text-xs text-yellow-400">{days} dias</span>
            )}
            {days <= 0 && (
              <span className="text-xs text-red-400">Expirado</span>
            )}
          </div>
        )
      },
    },
    {
      key: 'autoRenew',
      header: 'Auto-renovação',
      cell: (row) => (
        <Badge variant={row.autoRenew ? 'success' : 'secondary'}>
          {row.autoRenew ? 'Sim' : 'Não'}
        </Badge>
      ),
    },
    {
      key: 'transferLocked',
      header: 'Trava de transferência',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <ShieldCheck className={`h-3.5 w-3.5 ${row.transferLocked ? 'text-green-400' : 'text-muted'}`} />
          <span className="text-sm">{row.transferLocked ? 'Ativa' : 'Inativa'}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => statusBadge(row.status),
    },
  ]

  const expiringSoon = list.filter((d) => d.expiresAt && daysUntil(d.expiresAt) <= 30 && daysUntil(d.expiresAt) > 0)

  return (
    <div className="flex flex-col gap-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Domínios</h1>
        <p className="mt-1 text-sm text-muted">
          Domínios gerenciados pela ZFX Cloud em sua conta
        </p>
      </div>

      {/* Stats rápidos */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total', value: list.length },
          { label: 'Ativos', value: list.filter((d) => d.status === 'ACTIVE').length },
          { label: 'Vencendo em 30 dias', value: expiringSoon.length },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="flex flex-col gap-1 p-5">
              <span className="text-xs text-muted">{label}</span>
              <span className="text-2xl font-bold text-foreground">{value}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={list}
        keyExtractor={(r) => r.id}
        loading={isLoading}
        emptyMessage="Nenhum domínio cadastrado"
      />
    </div>
  )
}
