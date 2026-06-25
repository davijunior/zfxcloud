'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import { api } from '../../../../lib/api'
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from '@zfxcloud/ui'
import { formatCurrency, formatDate } from '@zfxcloud/ui'
import { Copy, Check, ArrowLeft, QrCode } from 'lucide-react'

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()

  const [copied, setCopied] = useState(false)
  const [payMethod, setPayMethod] = useState<'PIX' | 'BOLETO' | null>(null)

  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => api.get<any>(`/payments/invoices/${id}`),
  })

  const chargeMutation = useMutation({
    mutationFn: (method: 'PIX' | 'BOLETO') =>
      api.post<any>('/payments/charge', { invoiceId: id, paymentMethod: method }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoice', id] })
      qc.invalidateQueries({ queryKey: ['payments'] })
    },
  })

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-xl bg-surface-1" />
  }

  if (!invoice) return null

  const isPending = invoice.status === 'PENDING' || invoice.status === 'OVERDUE'

  return (
    <div className="flex flex-col gap-6 animate-fade-in max-w-2xl">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-sm text-muted hover:text-foreground transition-colors w-fit"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Fatura #{id.slice(-8).toUpperCase()}</CardTitle>
            <Badge
              variant={
                invoice.status === 'PAID' ? 'success'
                  : invoice.status === 'PENDING' ? 'warning'
                  : invoice.status === 'OVERDUE' ? 'danger'
                  : 'secondary'
              }
            >
              {invoice.status === 'PAID' ? 'Pago'
                : invoice.status === 'PENDING' ? 'Pendente'
                : invoice.status === 'OVERDUE' ? 'Em atraso'
                : 'Cancelado'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-4 rounded-lg bg-surface-2 p-4">
            {[
              { label: 'Plano', value: invoice.subscription?.plan?.name ?? '—' },
              { label: 'Valor', value: formatCurrency(invoice.amountInCents) },
              { label: 'Vencimento', value: formatDate(invoice.dueDate) },
              { label: 'Pago em', value: invoice.paidAt ? formatDate(invoice.paidAt) : '—' },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-xs text-muted">{label}</p>
                <p className="mt-0.5 font-medium text-foreground">{value}</p>
              </div>
            ))}
          </div>

          {/* PIX gerado */}
          {invoice.pixCode && (
            <div className="flex flex-col gap-3 rounded-xl border border-border p-5">
              <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                <QrCode className="h-4 w-4 text-zfx-400" />
                Pagar com PIX
              </p>
              {invoice.pixQrCode && (
                <img src={invoice.pixQrCode} alt="QR Code PIX" className="h-40 w-40 rounded-lg self-center" />
              )}
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate rounded-lg bg-surface-2 px-3 py-2 text-xs font-mono">
                  {invoice.pixCode}
                </code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyToClipboard(invoice.pixCode)}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          )}

          {/* Boleto gerado */}
          {invoice.boletoCode && (
            <div className="flex flex-col gap-3 rounded-xl border border-border p-5">
              <p className="text-sm font-semibold text-foreground">Boleto Bancário</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate rounded-lg bg-surface-2 px-3 py-2 text-xs font-mono">
                  {invoice.boletoCode}
                </code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyToClipboard(invoice.boletoCode)}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              {invoice.boletoUrl && (
                <a
                  href={invoice.boletoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-zfx-400 underline"
                >
                  Abrir PDF do boleto
                </a>
              )}
            </div>
          )}

          {/* Comprovante */}
          {invoice.receiptUrl && (
            <a
              href={invoice.receiptUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-sm text-zfx-400 underline"
            >
              Ver comprovante de pagamento
            </a>
          )}

          {/* Botões de pagamento */}
          {isPending && !invoice.pixCode && !invoice.boletoCode && (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium text-foreground">Escolha a forma de pagamento:</p>
              <div className="flex gap-3">
                <Button
                  variant="default"
                  loading={chargeMutation.isPending && payMethod === 'PIX'}
                  onClick={() => { setPayMethod('PIX'); chargeMutation.mutate('PIX') }}
                  className="flex-1"
                >
                  Gerar PIX
                </Button>
                <Button
                  variant="outline"
                  loading={chargeMutation.isPending && payMethod === 'BOLETO'}
                  onClick={() => { setPayMethod('BOLETO'); chargeMutation.mutate('BOLETO') }}
                  className="flex-1"
                >
                  Gerar Boleto
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
