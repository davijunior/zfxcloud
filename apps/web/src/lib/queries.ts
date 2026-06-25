/**
 * React Query — query keys e fetchers centralizados
 */
import { api } from './api'

export const queryKeys = {
  me: ['auth', 'me'] as const,
  hosting: ['hosting'] as const,
  domains: ['domains'] as const,
  invoices: (page = 1) => ['payments', 'invoices', page] as const,
  invoiceSummary: ['payments', 'summary'] as const,
  tickets: (page = 1, status?: string) => ['support', 'tickets', page, status] as const,
  ticket: (id: string) => ['support', 'ticket', id] as const,
  plans: ['plans'] as const,
}

export const fetchers = {
  me: () => api.get('/auth/me'),
  hosting: () => api.get('/hosting'),
  domains: () => api.get('/domains'),
  invoices: (page = 1, status?: string) =>
    api.get(`/payments/invoices?page=${page}${status ? `&status=${status}` : ''}`),
  invoiceSummary: () => api.get('/payments/summary'),
  tickets: (page = 1, status?: string) =>
    api.get(`/support/tickets?page=${page}${status ? `&status=${status}` : ''}`),
  ticket: (id: string) => api.get(`/support/tickets/${id}`),
}
