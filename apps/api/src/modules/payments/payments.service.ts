import { prisma } from '../../lib/db.js'
import { infinitepay } from '../../lib/infinitepay.js'
import { Errors } from '../../lib/errors.js'
import { paginated } from '@zfxcloud/types'
import type { CreateChargeInput, InvoiceListQuery } from '@zfxcloud/types'

export const PaymentsService = {
  async listInvoices(query: InvoiceListQuery, userId?: string) {
    const { page, limit, status } = query
    const skip = (page - 1) * limit

    const where = {
      ...(userId ? { userId } : {}),
      ...(status ? { status } : {}),
    }

    const [items, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { subscription: { include: { plan: true } } },
      }),
      prisma.invoice.count({ where }),
    ])

    return paginated(items, total, page, limit)
  },

  async getInvoice(id: string, userId?: string) {
    const invoice = await prisma.invoice.findFirst({
      where: { id, ...(userId ? { userId } : {}) },
      include: { subscription: { include: { plan: true } }, user: true },
    })

    if (!invoice) throw Errors.NOT_FOUND('Fatura')
    return invoice
  },

  async createCharge(input: CreateChargeInput, requestUserId: string) {
    const invoice = await prisma.invoice.findUnique({ where: { id: input.invoiceId } })
    if (!invoice) throw Errors.NOT_FOUND('Fatura')

    // Cliente só pode pagar as próprias faturas
    if (invoice.userId !== requestUserId) throw Errors.FORBIDDEN()

    if (invoice.status === 'PAID') {
      throw new Error('Esta fatura já foi paga')
    }

    if (invoice.status === 'CANCELLED') {
      throw new Error('Esta fatura foi cancelada')
    }

    const user = await prisma.user.findUnique({ where: { id: invoice.userId } })
    if (!user) throw Errors.NOT_FOUND('Usuário')

    const customerDocument = user.document ?? '00000000000'
    let updateData: Record<string, unknown> = { paymentMethod: input.paymentMethod }

    if (input.paymentMethod === 'PIX') {
      const charge = await infinitepay.createPixCharge({
        amount: invoice.amountInCents,
        description: invoice.description ?? `Fatura ZFX Cloud`,
        externalId: invoice.id,
        customerName: user.name,
        customerDocument,
      })

      updateData = {
        ...updateData,
        infinitePayId: charge.id,
        infinitePayStatus: charge.status,
        pixCode: charge.pix_code,
        pixQrCode: charge.pix_qr_code,
      }
    } else if (input.paymentMethod === 'BOLETO') {
      const dueDate = invoice.dueDate.toISOString().split('T')[0] ?? new Date().toISOString().split('T')[0]!
      const charge = await infinitepay.createBoletoCharge({
        amount: invoice.amountInCents,
        description: invoice.description ?? `Fatura ZFX Cloud`,
        externalId: invoice.id,
        customerName: user.name,
        customerDocument,
        dueDate,
      })

      updateData = {
        ...updateData,
        infinitePayId: charge.id,
        infinitePayStatus: charge.status,
        boletoCode: charge.boleto_code,
        boletoUrl: charge.boleto_url,
      }
    } else if (input.paymentMethod === 'CREDIT_CARD' && input.card) {
      const charge = await infinitepay.createCardCharge({
        amount: invoice.amountInCents,
        description: invoice.description ?? `Fatura ZFX Cloud`,
        externalId: invoice.id,
        customerName: user.name,
        customerDocument,
        card: input.card,
      }).catch(() => {
        throw Errors.PAYMENT_FAILED('Pagamento com cartão recusado')
      })

      updateData = {
        ...updateData,
        infinitePayId: charge.id,
        infinitePayStatus: charge.status,
      }
    }

    const updated = await prisma.invoice.update({
      where: { id: invoice.id },
      data: updateData,
    })

    return updated
  },

  async handleWebhook(payload: string, signature: string) {
    if (!infinitepay.verifyWebhookSignature(payload, signature)) {
      throw Errors.UNAUTHORIZED()
    }

    const event = JSON.parse(payload) as {
      type: string
      data: { external_id: string; status: string; paid_at?: string; receipt_url?: string }
    }

    if (event.type === 'charge.paid') {
      await prisma.invoice.update({
        where: { id: event.data.external_id },
        data: {
          status: 'PAID',
          paidAt: event.data.paid_at ? new Date(event.data.paid_at) : new Date(),
          receiptUrl: event.data.receipt_url,
          infinitePayStatus: 'paid',
        },
      })
    }

    if (event.type === 'charge.expired' || event.type === 'charge.failed') {
      await prisma.invoice.update({
        where: { id: event.data.external_id },
        data: {
          status: event.type === 'charge.expired' ? 'OVERDUE' : 'CANCELLED',
          infinitePayStatus: event.data.status,
        },
      })
    }

    return { received: true }
  },

  async summary(userId: string) {
    const [pending, paid, overdue] = await Promise.all([
      prisma.invoice.aggregate({
        where: { userId, status: 'PENDING' },
        _sum: { amountInCents: true },
        _count: true,
      }),
      prisma.invoice.aggregate({
        where: { userId, status: 'PAID' },
        _sum: { amountInCents: true },
        _count: true,
      }),
      prisma.invoice.aggregate({
        where: { userId, status: 'OVERDUE' },
        _sum: { amountInCents: true },
        _count: true,
      }),
    ])

    const next = await prisma.invoice.findFirst({
      where: { userId, status: 'PENDING' },
      orderBy: { dueDate: 'asc' },
    })

    return {
      pending: { amount: pending._sum.amountInCents ?? 0, count: pending._count },
      paid: { amount: paid._sum.amountInCents ?? 0, count: paid._count },
      overdue: { amount: overdue._sum.amountInCents ?? 0, count: overdue._count },
      nextDue: next,
    }
  },
}
