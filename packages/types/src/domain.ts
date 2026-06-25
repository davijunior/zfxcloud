import { z } from 'zod'

export const DomainSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  registrar: z.string().nullable(),
  status: z.enum(['ACTIVE', 'EXPIRING_SOON', 'EXPIRED', 'TRANSFERRING']),
  expiresAt: z.string().datetime().nullable(),
  autoRenew: z.boolean(),
  transferLocked: z.boolean(),
  dnsRecords: z.unknown().nullable(),
  notes: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const CreateDomainSchema = z.object({
  userId: z.string(),
  name: z.string().regex(/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z]{2,})+$/, 'Domínio inválido'),
  registrar: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
  autoRenew: z.boolean().default(true),
  notes: z.string().optional(),
})

export const UpdateDomainSchema = z.object({
  registrar: z.string().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  autoRenew: z.boolean().optional(),
  transferLocked: z.boolean().optional(),
  status: z.enum(['ACTIVE', 'EXPIRING_SOON', 'EXPIRED', 'TRANSFERRING']).optional(),
  dnsRecords: z.unknown().optional(),
  notes: z.string().nullable().optional(),
})

export type Domain = z.infer<typeof DomainSchema>
export type CreateDomainInput = z.infer<typeof CreateDomainSchema>
export type UpdateDomainInput = z.infer<typeof UpdateDomainSchema>
