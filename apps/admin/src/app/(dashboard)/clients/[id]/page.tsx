'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import { api } from '../../../../lib/api'
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, ProgressBar } from '@zfxcloud/ui'
import { formatCurrency, formatDate, formatDateTime, formatBytes } from '@zfxcloud/ui'
import { ArrowLeft, Mail, Globe, Server, CreditCard, HeadphonesIcon } from 'lucide-react'

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()

  const { data: client, isLoading } = useQuery({
    queryKey: ['admin', 'client', id],
    queryFn: () => api.get<any>(`/clients/${id}`),
  })

  const toggleActive = useMutation({
    mutationFn: () => api.patch(`/clients/${id}`, { isActive: !client?.isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'client', id] }),
  })

  if (isLoading) return <div className="h-64 animate-pulse rounded-xl bg-surface-1" />
  if (!client) return null

  const sub = client.subscription
  const plan = sub?.plan

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <button onClick={() => router.back()} className="flex items-center gap-2 text-sm text-muted hover:text-foreground w-fit">
        <ArrowLeft className="h-4 w-4" />
        Voltar para Clientes
      </button>

      {/* Header do cliente */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{client.name}</h1>
          <p className="text-sm text-muted">{client.email}</p>
          {client.phone && <p className="text-sm text-muted">{client.phone}</p>}
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={client.isActive ? 'success' : 'danger'}>
            {client.isActive ? 'Conta Ativa' : 'Conta Inativa'}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            loading={toggleActive.isPending}
            onClick={() => toggleActive.mutate()}
          >
            {client.isActive ? 'Desativar' : 'Ativar'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Assinatura */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-muted" /> Assinatura
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {sub ? (
              <>
                <div className="flex justify-between">
                  <span className="text-muted">Plano</span>
                  <span className="font-medium">{plan?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Status</span>
                  <Badge variant={sub.status === 'ACTIVE' ? 'success' : 'danger'}>
                    {sub.status === 'ACTIVE' ? 'Ativa' : 'Suspensa'}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Início</span>
                  <span>{formatDate(sub.startDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Vencimento</span>
                  <span>{formatDate(sub.endDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Suporte incluso</span>
                  <span>{plan?.supportHours}h/período</span>
                </div>
              </>
            ) : (
              <p className="text-muted">Sem assinatura ativa</p>
            )}
          </CardContent>
        </Card>

        {/* Hospedagem */}
        {client.hostingAccounts?.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Server className="h-4 w-4 text-muted" /> Hospedagem
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {client.hostingAccounts.map((h: any) => (
                <div key={h.id} className="flex flex-col gap-3">
                  <p className="text-sm font-medium">{h.label} — <span className="font-mono text-xs text-muted">{h.primaryDomain}</span></p>
                  <ProgressBar
                    label="Disco"
                    value={(h.diskUsedMB / h.diskLimitMB) * 100}
                    sublabel={`${formatBytes(h.diskUsedMB)} / ${formatBytes(h.diskLimitMB)}`}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Domínios */}
        {client.domains?.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-muted" /> Domínios ({client.domains.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-2">
                {client.domains.map((d: any) => (
                  <li key={d.id} className="flex items-center justify-between text-sm">
                    <span className="font-mono">{d.name}</span>
                    <div className="flex items-center gap-2">
                      {d.expiresAt && <span className="text-xs text-muted">{formatDate(d.expiresAt)}</span>}
                      <Badge variant={d.status === 'ACTIVE' ? 'success' : d.status === 'EXPIRING_SOON' ? 'warning' : 'danger'}>
                        {d.status === 'ACTIVE' ? 'Ativo' : d.status === 'EXPIRING_SOON' ? 'Vencendo' : 'Expirado'}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Últimas faturas */}
        {client.invoices?.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-muted" /> Faturas Recentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-2">
                {client.invoices.map((inv: any) => (
                  <li key={inv.id} className="flex items-center justify-between text-sm">
                    <span>{formatCurrency(inv.amountInCents)}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted">{formatDate(inv.dueDate)}</span>
                      <Badge variant={inv.status === 'PAID' ? 'success' : inv.status === 'PENDING' ? 'warning' : 'danger'}>
                        {inv.status === 'PAID' ? 'Pago' : inv.status === 'PENDING' ? 'Pendente' : 'Atraso'}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Meta */}
      <p className="text-xs text-muted">
        Cliente desde {formatDateTime(client.createdAt)} · Último acesso: {client.lastLoginAt ? formatDateTime(client.lastLoginAt) : 'nunca'}
      </p>
    </div>
  )
}
