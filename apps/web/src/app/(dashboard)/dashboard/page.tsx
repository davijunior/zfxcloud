'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchers, queryKeys } from '../../../lib/queries'
import { StatCard, ProgressBar, Card, CardContent, CardHeader, CardTitle, Badge } from '@zfxcloud/ui'
import { formatCurrency, formatDate, daysUntil } from '@zfxcloud/ui'
import { Server, Globe, CreditCard, Clock, AlertTriangle } from 'lucide-react'
import type { Metadata } from 'next'

export default function DashboardPage() {
  const { data: user } = useQuery({ queryKey: queryKeys.me, queryFn: () => fetchers.me() as any })
  const { data: hosting } = useQuery({ queryKey: queryKeys.hosting, queryFn: () => fetchers.hosting() as any })
  const { data: domains } = useQuery({ queryKey: queryKeys.domains, queryFn: () => fetchers.domains() as any })
  const { data: summary } = useQuery({ queryKey: queryKeys.invoiceSummary, queryFn: () => fetchers.invoiceSummary() as any })

  const subscription = user?.subscription
  const plan = subscription?.plan
  const hostingAccount = hosting?.[0]

  const diskPercent = hostingAccount
    ? (hostingAccount.diskUsedMB / hostingAccount.diskLimitMB) * 100
    : 0

  const daysToExpire = subscription?.endDate ? daysUntil(subscription.endDate) : null

  const expiringDomains = (domains ?? []).filter(
    (d: any) => d.status === 'EXPIRING_SOON' || (d.expiresAt && daysUntil(d.expiresAt) <= 30),
  )

  return (
    <div className="flex flex-col gap-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Bom dia{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Aqui está o resumo da sua conta ZFX Cloud
        </p>
      </div>

      {/* Alertas */}
      {(summary?.overdue?.count > 0 || expiringDomains.length > 0 || (daysToExpire !== null && daysToExpire <= 15)) && (
        <div className="flex flex-col gap-2">
          {summary?.overdue?.count > 0 && (
            <div className="flex items-center gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Você tem {summary.overdue.count} fatura(s) em atraso totalizando{' '}
              {formatCurrency(summary.overdue.amount)}.{' '}
              <a href="/payments" className="underline">Regularizar agora</a>
            </div>
          )}
          {daysToExpire !== null && daysToExpire <= 15 && daysToExpire > 0 && (
            <div className="flex items-center gap-3 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-400">
              <Clock className="h-4 w-4 shrink-0" />
              Seu plano vence em <strong>{daysToExpire} dias</strong> ({formatDate(subscription.endDate)}).{' '}
              <a href="/payments" className="underline">Renovar</a>
            </div>
          )}
          {expiringDomains.length > 0 && (
            <div className="flex items-center gap-3 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-400">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {expiringDomains.length} domínio(s) próximo(s) do vencimento.{' '}
              <a href="/domains" className="underline">Ver domínios</a>
            </div>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Plano Atual"
          value={plan?.name ?? '—'}
          description={subscription ? `Vence em ${formatDate(subscription.endDate)}` : 'Sem assinatura'}
          icon={<Server className="h-5 w-5" />}
        />
        <StatCard
          title="Próximo Pagamento"
          value={summary?.nextDue ? formatCurrency(summary.nextDue.amountInCents) : 'R$ 0,00'}
          description={summary?.nextDue ? `Vence em ${formatDate(summary.nextDue.dueDate)}` : 'Nenhum pendente'}
          icon={<CreditCard className="h-5 w-5" />}
        />
        <StatCard
          title="Domínios Ativos"
          value={(domains ?? []).filter((d: any) => d.status === 'ACTIVE').length}
          description={`${(domains ?? []).length} domínio(s) total`}
          icon={<Globe className="h-5 w-5" />}
        />
        <StatCard
          title="Horas de Suporte"
          value={`${plan?.supportHours ?? 0}h`}
          description="Horas inclusas no plano"
          icon={<Clock className="h-5 w-5" />}
        />
      </div>

      {/* Hospedagem e Domínios */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Uso de hospedagem */}
        <Card>
          <CardHeader>
            <CardTitle>Uso de Hospedagem</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {hostingAccount ? (
              <>
                <ProgressBar
                  label="Disco"
                  value={diskPercent}
                  sublabel={`${(hostingAccount.diskUsedMB / 1024).toFixed(2)} GB / ${(hostingAccount.diskLimitMB / 1024).toFixed(0)} GB`}
                />
                <ProgressBar
                  label="Banda"
                  value={(hostingAccount.bandwidthUsedMB / hostingAccount.bandwidthLimitMB) * 100}
                  sublabel={`${(hostingAccount.bandwidthUsedMB / 1024).toFixed(2)} GB / ${(hostingAccount.bandwidthLimitMB / 1024).toFixed(0)} GB`}
                />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">Domínio principal</span>
                  <span className="font-mono text-foreground">{hostingAccount.primaryDomain}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">PHP</span>
                  <span className="text-foreground">{hostingAccount.phpVersion ?? 'N/A'}</span>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">Nenhuma conta de hospedagem configurada.</p>
            )}
          </CardContent>
        </Card>

        {/* Domínios */}
        <Card>
          <CardHeader>
            <CardTitle>Domínios</CardTitle>
          </CardHeader>
          <CardContent>
            {(domains ?? []).length === 0 ? (
              <p className="text-sm text-muted">Nenhum domínio cadastrado.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {(domains ?? []).slice(0, 5).map((domain: any) => (
                  <li key={domain.id} className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm text-foreground truncate">{domain.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {domain.expiresAt && (
                        <span className="text-xs text-muted">{formatDate(domain.expiresAt)}</span>
                      )}
                      <Badge
                        variant={
                          domain.status === 'ACTIVE'
                            ? 'success'
                            : domain.status === 'EXPIRING_SOON'
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {domain.status === 'ACTIVE'
                          ? 'Ativo'
                          : domain.status === 'EXPIRING_SOON'
                            ? 'Vencendo'
                            : 'Expirado'}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
