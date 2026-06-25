import { z } from 'zod'

export const InvoiceSchema = z.object({
  id: z.string(),
  userId: z.string(),
  subscriptionId: z.string(),
  amountInCents: z.number().int(),
  status: z.enum(['PENDING', 'PAID', 'OVERDUE', 'CANCELLED']),
  paymentMethod: z.enum(['PIX', 'CREDIT_CARD', 'BOLETO']).nullable(),
  dueDate: z.string().datetime(),
  paidAt: z.string().datetime().nullable(),
  pixCode: z.string().nullable(),
  pixQrCode: z.string().nullable(),
  boletoCode: z.string().nullable(),
  boletoUrl: z.string().nullable(),
  receiptUrl: z.string().nullable(),
  description: z.string().nullable(),
  periodStart: z.string().datetime().nullable(),
  periodEnd: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const CreateChargeSchema = z.object({
  invoiceId: z.string(),
  paymentMethod: z.enum(['PIX', 'CREDIT_CARD', 'BOLETO']),
  // Apenas para cartão
  card: z
    .object({
      number: z.string(),
      holderName: z.string(),
      expMonth: z.string(),
      expYear: z.string(),
      cvv: z.string(),
    })
    .optional(),
})

export const InvoiceListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['PENDING', 'PAID', 'OVERDUE', 'CANCELLED']).optional(),
  userId: z.string().optional(),
})

export const PlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  priceInCents: z.number().int(),
  periodDays: z.number().int(),
  supportHours: z.number().int(),
  diskGB: z.number(),
  emailAccounts: z.number().int(),
  maxDomains: z.number().int(),
  isActive: z.boolean(),
})

export const SubscriptionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  planId: z.string(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED']),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  autoRenew: z.boolean(),
  plan: PlanSchema,
})

export type Invoice = z.infer<typeof InvoiceSchema>
export type CreateChargeInput = z.infer<typeof CreateChargeSchema>
export type InvoiceListQuery = z.infer<typeof InvoiceListQuerySchema>
export type Plan = z.infer<typeof PlanSchema>
export type Subscription = z.infer<typeof SubscriptionSchema>
