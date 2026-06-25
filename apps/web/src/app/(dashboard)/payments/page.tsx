'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchers, queryKeys } from '../../../lib/queries'
import { Card, CardContent, CardHeader, CardTitle, StatCard, DataTable, Badge, Button, type Column } from '@zfxcloud/ui'
import { formatCurrency, formatDate } from '@zfxcloud/ui'
import { CreditCard, TrendingUp, AlertCircle, CheckCircle2, Download } from 'lucide-react'

function statusBadge(status: string) {
  const map: Record<string, { variant: 'success' | 'warning' | 'danger' | 'secondary'; label: string }> = {
    PAID: { variant: 'success', label: 'Pago' },
    PENDING: { variant: 'warning', label: 'Pendente' },
    OVERDUE: { variant: 'danger', label: 'Em atraso' },
    CANCELLED: { variant: 'secondary', label: 'Cancelado' },
  }
  const s = map[status] ?? { variant: 'secondary' as const, label: status }
  return <Badge variant={s.variant}>{s.label}</Badge>
}

function methodLabel(method: string | null) {
  if (!method) return '—'
  const map: Record<string, string> = { PIX: 'PIX', CREDIT_CARD: 'Cartão', BOLETO: 'Boleto' }
  return map[method] ?? method
}

export default function PaymentsPage() {
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string | undefined>()

  const { data: summary } = useQuery({
    queryKey: queryKeys.invoiceSummary,
    queryFn: () => fetchers.invoiceSummary() as any,
  })
  const { data: invoicesData, isLoading } = useQuery({
    queryKey: queryKeys.invoices(page),
    queryFn: () => fetchers.invoices(page, statusFilter) as any,
  })

  const columns: Column<any>[] = [
    {
      key: 'description',
      header: 'Descrição',
      cell: (row) => (
        <div className="flex flex-col">
          <span className="text-sm font-medium">{row.subscription?.plan?.name ?? 'Assinatura'}</span>
          {row.periodStart && (
            <span className="text-xs text-muted">
              {formatDate(row.periodStart)} — {formatDate(row.periodEnd)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Valor',
      cell: (row) => (
        <span className="font-semibold">{formatCurrency(row.amountInCents)}</span>
      ),
    },
    {
      key: 'method',
      header: 'Método',
      cell: (row) => <span className="text-muted">{methodLabel(row.paymentMethod)}</span>,
    },
    {
      key: 'dueDate',
      header: 'Vencimento',
      cell: (row) => <span>{formatDate(row.dueDate)}</span>,
    },
    {
      key: 'paidAt',
      header: 'Pago em',
      cell: (row) => (
        <span className="text-muted">{row.paidAt ? formatDate(row.paidAt) : '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => statusBadge(row.status),
    },
    {
      key: 'actions',
      header: '',
      cell: (row) => (
        <div className="flex items-center gap-2">
          {row.status === 'PENDING' && (
            <Button size="sm" asChild>
              <a href={`/payments/${row.id}`}>Pagar</a>
            </Button>
          )}
          {row.receiptUrl && (
            <a
              href={row.receiptUrl}
              target="_blank"
              rel="noreferrer"
              className="text-muted hover:text-foreground transition-colors"
              title="Baixar comprovante"
            >
              <Download className="h-4 w-4" />
            </a>
          )}
        </div>
      ),
    },
  ]

  const invoices: any[] = invoicesData?.items ?? []
  const pagination = invoicesData?.pagination

  return (
    <div className="flex flex-col gap-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Pagamentos</h1>
        <p className="mt-1 text-sm text-muted">
          Histórico de faturas e cobranças da sua assinatura
        </p>
      </div>

      {/* Resumo financeiro */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Próximo Pagamento"
          value={summary?.nextDue ? formatCurrency(summary.nextDue.amountInCents) : 'R$ 0,00'}
          description={summary?.nextDue ? `Vence em ${formatDate(summary.nextDue.dueDate)}` : 'Nenhum pendente'}
          icon={<CreditCard className="h-5 w-5" />}
        />
        <StatCard
          title="Total Pago"
          value={formatCurrency(summary?.paid?.amount ?? 0)}
          description={`${summary?.paid?.count ?? 0} fatura(s) paga(s)`}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          title="Em Atraso"
          value={formatCurrency(summary?.overdue?.amount ?? 0)}
          description={`${summary?.overdue?.count ?? 0} fatura(s) em atraso`}
          icon={<AlertCircle className="h-5 w-5" />}
          className={summary?.overdue?.count > 0 ? 'border-red-500/30' : ''}
        />
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-2">
        {['Todas', 'PENDING', 'PAID', 'OVERDUE', 'CANCELLED'].map((s) => {
          const val = s === 'Todas' ? undefined : s
          const labels: Record<string, string> = {
            Todas: 'Todas', PENDING: 'Pendentes', PAID: 'Pagas', OVERDUE: 'Em atraso', CANCELLED: 'Canceladas',
          }
          return (
            <button
              key={s}
              onClick={() => { setStatusFilter(val); setPage(1) }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                statusFilter === val
                  ? 'bg-zfx-500 text-white'
                  : 'bg-surface-2 text-muted hover:text-foreground'
              }`}
            >
              {labels[s]}
            </button>
          )
        })}
      </div>

      {/* Tabela */}
      <DataTable
        columns={columns}
        data={invoices}
        keyExtractor={(r) => r.id}
        loading={isLoading}
        emptyMessage="Nenhuma fatura encontrada"
      />

      {/* Paginação */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!pagination.hasPrev}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </Button>
          <span className="text-sm text-muted">
            {pagination.page} / {pagination.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!pagination.hasNext}
            onClick={() => setPage((p) => p + 1)}
          >
            Próxima
          </Button>
        </div>
      )}
    </div>
  )
}
