'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchers, queryKeys } from '../../../lib/queries'
import { Card, CardContent, CardHeader, CardTitle, Badge, ProgressBar } from '@zfxcloud/ui'
import { formatBytes, formatDateTime } from '@zfxcloud/ui'
import { Server, Mail, RefreshCw } from 'lucide-react'

export default function HostingPage() {
  const { data: accounts, isLoading } = useQuery({
    queryKey: queryKeys.hosting,
    queryFn: () => fetchers.hosting() as any,
  })

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-48 animate-pulse rounded-xl bg-surface-1" />
        ))}
      </div>
    )
  }

  const list: any[] = accounts ?? []

  return (
    <div className="flex flex-col gap-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Hospedagem</h1>
        <p className="mt-1 text-sm text-muted">
          Detalhes e uso das suas contas de hospedagem
        </p>
      </div>

      {list.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted">
            Nenhuma conta de hospedagem configurada.
          </CardContent>
        </Card>
      ) : (
        list.map((account) => {
          const diskPct = (account.diskUsedMB / account.diskLimitMB) * 100
          const bwPct = (account.bandwidthUsedMB / account.bandwidthLimitMB) * 100

          return (
            <Card key={account.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zfx-500/10">
                      <Server className="h-4 w-4 text-zfx-400" />
                    </div>
                    <div>
                      <CardTitle>{account.label}</CardTitle>
                      <p className="text-xs text-muted font-mono mt-0.5">{account.primaryDomain}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {account.phpVersion && (
                      <Badge variant="secondary">PHP {account.phpVersion}</Badge>
                    )}
                    <Badge variant={account.status === 'ACTIVE' ? 'success' : 'warning'}>
                      {account.status === 'ACTIVE' ? 'Ativo' : account.status === 'SUSPENDED' ? 'Suspenso' : 'Pendente'}
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-6">
                {/* Uso de recursos */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <ProgressBar
                    label="Disco"
                    value={diskPct}
                    sublabel={`${formatBytes(account.diskUsedMB)} / ${formatBytes(account.diskLimitMB)}`}
                  />
                  <ProgressBar
                    label="Banda Mensal"
                    value={bwPct}
                    sublabel={`${formatBytes(account.bandwidthUsedMB)} / ${formatBytes(account.bandwidthLimitMB)}`}
                  />
                </div>

                {/* Info técnica */}
                <div className="grid grid-cols-2 gap-4 rounded-lg bg-surface-2 p-4 sm:grid-cols-4">
                  {[
                    { label: 'Disco usado', value: formatBytes(account.diskUsedMB) },
                    { label: 'Disco total', value: formatBytes(account.diskLimitMB) },
                    { label: 'Banda usada', value: formatBytes(account.bandwidthUsedMB) },
                    { label: 'Última sync', value: account.lastSyncAt ? formatDateTime(account.lastSyncAt) : '—' },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <p className="text-xs text-muted">{label}</p>
                      <p className="mt-0.5 text-sm font-medium text-foreground">{value}</p>
                    </div>
                  ))}
                </div>

                {/* E-mails */}
                {account.emails?.length > 0 && (
                  <div>
                    <p className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
                      <Mail className="h-4 w-4 text-muted" />
                      Contas de e-mail ({account.emails.length})
                    </p>
                    <ul className="flex flex-col gap-2">
                      {account.emails.map((email: any) => (
                        <li
                          key={email.id}
                          className="flex items-center justify-between rounded-lg border border-border px-4 py-2.5"
                        >
                          <span className="text-sm font-mono text-foreground">{email.address}</span>
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-muted">
                              {formatBytes(email.diskUsedMB)} / {formatBytes(email.diskLimitMB)}
                            </span>
                            <Badge variant={email.isActive ? 'success' : 'secondary'}>
                              {email.isActive ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })
      )}
    </div>
  )
}
