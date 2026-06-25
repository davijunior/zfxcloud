'use client'

import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { StatCard, Card, CardContent, CardHeader, CardTitle, Badge, DataTable, type Column } from '@zfxcloud/ui'
import { formatCurrency, formatDate, formatDateTime } from '@zfxcloud/ui'
import { Users, CreditCard, Globe, HeadphonesIcon, AlertTriangle, TrendingUp } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

export default function AdminDashboardPage() {
  const { data: clientStats } = useQuery({
    queryKey: ['admin', 'client-stats'],
    queryFn: () => api.get<any>('/clients/stats'),
  })

  const { data: invoices } = useQuery({
    queryKey: ['admin', 'recent-invoices'],
    queryFn: () => api.get<any>('/payments/admin/invoices?limit=8&page=1'),
  })

  const { data: tickets } = useQuery({
    queryKey: ['admin', 'tickets'],
    queryFn: () => api.get<any>('/support/tickets?limit=8&page=1'),
  })

  const { data: expiringDomains } = useQuery({
    queryKey: ['admin', 'expiring-domains'],
    queryFn: () => api.get<any>('/domains/admin/expiring?days=30'),
  })

  const recentInvoices: any[] = invoices?.items ?? []
  const openTickets: any[] = (tickets?.items ?? []).filter((t: any) => t.status === 'OPEN' || t.status === 'IN_PROGRESS')
  const expiring: any[] = expiringDomains ?? []

  const invoiceCols: Column<any>[] = [
    {
      key: 'client',
      header: 'Cliente',
      cell: (row) => <span className="text-sm">{row.user?.name ?? '—'}</span>,
    },
    {
      key: 'amount',
      header: 'Valor',
      cell: (row) => <span className="font-semibold">{formatCurrency(row.amountInCents)}</span>,
    },
    {
      key: 'due',
      header: 'Vencimento',
      cell: (row) => <span className="text-muted text-xs">{formatDate(row.dueDate)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => (
        <Badge variant={row.status === 'PAID' ? 'success' : row.status === 'PENDING' ? 'warning' : 'danger'}>
          {row.status === 'PAID' ? 'Pago' : row.status === 'PENDING' ? 'Pendente' : 'Atraso'}
        </Badge>
      ),
    },
  ]

  const ticketCols: Column<any>[] = [
    {
      key: 'subject',
      header: 'Assunto',
      cell: (row) => (
        <a href={`/support/${row.id}`} className="text-sm font-medium hover:text-zfx-400 transition-colors">
          {row.subject}
        </a>
      ),
    },
    {
      key: 'client',
      header: 'Cliente',
      cell: (row) => <span className="text-xs text-muted">{row.user?.name ?? '—'}</span>,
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
      key: 'updated',
      header: 'Atualizado',
      cell: (row) => <span className="text-xs text-muted">{formatDateTime(row.updatedAt)}</span>,
    },
  ]

  return (
    <div className="flex flex-col gap-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">Visão geral do ZFX Cloud</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Clientes Totais"
          value={clientStats?.total ?? '—'}
          description={`${clientStats?.active ?? 0} ativos`}
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          title="Assinaturas Ativas"
          value={clientStats?.active ?? '—'}
          description={`${clientStats?.suspended ?? 0} suspensos`}
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <StatCard
          title="Tickets Abertos"
          value={openTickets.length}
          description="Aguardando resposta"
          icon={<HeadphonesIcon className="h-5 w-5" />}
          className={openTickets.length > 0 ? 'border-yellow-500/20' : ''}
        />
        <StatCard
          title="Domínios Vencendo"
          value={expiring.length}
          description="Nos próximos 30 dias"
          icon={<Globe className="h-5 w-5" />}
          className={expiring.length > 0 ? 'border-red-500/20' : ''}
        />
      </div>

      {/* Alertas de domínios vencendo */}
      {expiring.length > 0 && (
        <Card className="border-yellow-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-400">
              <AlertTriangle className="h-4 w-4" />
              Domínios Vencendo em 30 Dias
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2">
              {expiring.slice(0, 5).map((d: any) => (
                <li key={d.id} className="flex items-center justify-between text-sm">
                  <span className="font-mono text-foreground">{d.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted">{d.user?.name}</span>
                    <span className="text-xs text-yellow-400">{formatDate(d.expiresAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Faturas recentes */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Faturas Recentes</CardTitle>
              <a href="/payments" className="text-xs text-zfx-400 hover:underline">Ver todas</a>
            </div>
          </CardHeader>
          <CardContent className="p-0 pb-2">
            <DataTable
              columns={invoiceCols}
              data={recentInvoices}
              keyExtractor={(r) => r.id}
              emptyMessage="Nenhuma fatura"
              className="border-0 rounded-none"
            />
          </CardContent>
        </Card>

        {/* Tickets abertos */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Tickets em Aberto</CardTitle>
              <a href="/support" className="text-xs text-zfx-400 hover:underline">Ver todos</a>
            </div>
          </CardHeader>
          <CardContent className="p-0 pb-2">
            <DataTable
              columns={ticketCols}
              data={openTickets}
              keyExtractor={(r) => r.id}
              emptyMessage="Nenhum ticket aberto"
              className="border-0 rounded-none"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
