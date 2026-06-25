import { z } from 'zod'

export const ZfxServiceSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  priceInCents: z.number(),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
})

export const ClientServiceSchema = z.object({
  id: z.string(),
  userId: z.string(),
  serviceId: z.string(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED']),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().nullable(),
  metadata: z.record(z.unknown()).nullable(),
  createdAt: z.string().datetime(),
  service: ZfxServiceSchema.optional(),
})

export const CreateZfxServiceSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  priceInCents: z.number().int().positive(),
})

export const AssignServiceSchema = z.object({
  userId: z.string(),
  serviceId: z.string(),
  endDate: z.string().datetime().optional(),
  metadata: z.record(z.unknown()).optional(),
})

export const UpdateClientServiceSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED']).optional(),
  endDate: z.string().datetime().optional().nullable(),
  metadata: z.record(z.unknown()).optional(),
})

export type ZfxService = z.infer<typeof ZfxServiceSchema>
export type ClientService = z.infer<typeof ClientServiceSchema>
export type CreateZfxServiceInput = z.infer<typeof CreateZfxServiceSchema>
export type AssignServiceInput = z.infer<typeof AssignServiceSchema>
export type UpdateClientServiceInput = z.infer<typeof UpdateClientServiceSchema>
