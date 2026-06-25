import { z } from 'zod'

export const EmailAccountSchema = z.object({
  id: z.string(),
  hostingAccountId: z.string(),
  address: z.string().email(),
  displayName: z.string().nullable(),
  diskUsedMB: z.number(),
  diskLimitMB: z.number(),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
})

export const HostingAccountSchema = z.object({
  id: z.string(),
  userId: z.string(),
  label: z.string(),
  primaryDomain: z.string(),
  diskUsedMB: z.number(),
  diskLimitMB: z.number(),
  bandwidthUsedMB: z.number(),
  bandwidthLimitMB: z.number(),
  phpVersion: z.string().nullable(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING']),
  lastSyncAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  emails: z.array(EmailAccountSchema).optional(),
})

export const CreateHostingAccountSchema = z.object({
  userId: z.string(),
  label: z.string().min(1).max(100),
  primaryDomain: z.string(),
  diskLimitMB: z.number().positive(),
  bandwidthLimitMB: z.number().positive(),
  phpVersion: z.string().optional(),
  hostingerUsername: z.string().optional(),
})

export const UpdateHostingSchema = z.object({
  label: z.string().min(1).max(100).optional(),
  diskUsedMB: z.number().nonnegative().optional(),
  bandwidthUsedMB: z.number().nonnegative().optional(),
  phpVersion: z.string().optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING']).optional(),
})

export type EmailAccount = z.infer<typeof EmailAccountSchema>
export type HostingAccount = z.infer<typeof HostingAccountSchema>
export type CreateHostingAccountInput = z.infer<typeof CreateHostingAccountSchema>
export type UpdateHostingInput = z.infer<typeof UpdateHostingSchema>
