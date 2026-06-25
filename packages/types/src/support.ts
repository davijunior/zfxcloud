import { z } from 'zod'

export const TicketMessageSchema = z.object({
  id: z.string(),
  ticketId: z.string(),
  authorId: z.string(),
  authorRole: z.enum(['CLIENT', 'ADMIN']),
  body: z.string(),
  isInternal: z.boolean(),
  readAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
})

export const SupportTicketSchema = z.object({
  id: z.string(),
  userId: z.string(),
  subject: z.string(),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_CLIENT', 'RESOLVED', 'CLOSED']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  hoursUsed: z.number(),
  assignedTo: z.string().nullable(),
  resolvedAt: z.string().datetime().nullable(),
  closedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  messages: z.array(TicketMessageSchema).optional(),
  messageCount: z.number().int().optional(),
})

export const CreateTicketSchema = z.object({
  subject: z.string().min(5, 'Assunto muito curto').max(200),
  body: z.string().min(20, 'Descrição muito curta').max(5000),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
})

export const ReplyTicketSchema = z.object({
  body: z.string().min(1).max(5000),
  isInternal: z.boolean().default(false),
})

export const UpdateTicketSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_CLIENT', 'RESOLVED', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  assignedTo: z.string().nullable().optional(),
  hoursUsed: z.number().nonnegative().optional(),
})

export const TicketListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_CLIENT', 'RESOLVED', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  userId: z.string().optional(),
})

export type TicketMessage = z.infer<typeof TicketMessageSchema>
export type SupportTicket = z.infer<typeof SupportTicketSchema>
export type CreateTicketInput = z.infer<typeof CreateTicketSchema>
export type ReplyTicketInput = z.infer<typeof ReplyTicketSchema>
export type UpdateTicketInput = z.infer<typeof UpdateTicketSchema>
export type TicketListQuery = z.infer<typeof TicketListQuerySchema>
