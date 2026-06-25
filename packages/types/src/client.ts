import { z } from 'zod'

export const ClientSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  document: z.string().nullable(),
  role: z.enum(['CLIENT', 'ADMIN']),
  isActive: z.boolean(),
  avatarUrl: z.string().nullable(),
  lastLoginAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const UpdateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().optional(),
  document: z.string().optional(),
})

export const CreateClientSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().optional(),
  document: z.string().optional(),
  password: z.string().min(8),
  planSlug: z.string(),
  planStartDate: z.string().datetime().optional(),
})

export const UpdateClientSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().nullable().optional(),
  document: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
})

export const ClientListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
})

export type Client = z.infer<typeof ClientSchema>
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>
export type CreateClientInput = z.infer<typeof CreateClientSchema>
export type UpdateClientInput = z.infer<typeof UpdateClientSchema>
export type ClientListQuery = z.infer<typeof ClientListQuerySchema>
