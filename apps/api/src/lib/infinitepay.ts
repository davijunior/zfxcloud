/**
 * InfinitePay REST API Adapter
 *
 * Documentação: https://developers.infinitepay.io
 * Suporta: PIX, Cartão de crédito, Boleto
 */
import { env } from './env.js'

const BASE_URL =
  env.INFINITEPAY_ENV === 'production'
    ? 'https://api.infinitepay.io/v2'
    : 'https://sandbox.infinitepay.io/v2'

// ─── Types ────────────────────────────────────────────────────────────────

interface TokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}

export interface ChargePixResponse {
  id: string
  status: string
  pix_code: string
  pix_qr_code: string
  amount: number
  expires_at: string
}

export interface ChargeBoletoResponse {
  id: string
  status: string
  boleto_code: string
  boleto_url: string
  amount: number
  due_date: string
}

export interface ChargeCardResponse {
  id: string
  status: string
  amount: number
  authorization_code?: string
  nsu?: string
}

export interface ChargeStatusResponse {
  id: string
  status: 'pending' | 'paid' | 'failed' | 'expired' | 'cancelled'
  amount: number
  paid_at?: string
  receipt_url?: string
}

// ─── Client ───────────────────────────────────────────────────────────────

class InfinitePayClient {
  private accessToken: string | null = null
  private tokenExpiresAt: number = 0

  private async getToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt) {
      return this.accessToken
    }

    const res = await fetch(`${BASE_URL}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: env.INFINITEPAY_CLIENT_ID,
        client_secret: env.INFINITEPAY_CLIENT_SECRET,
        grant_type: 'client_credentials',
      }),
    })

    if (!res.ok) {
      throw new Error(`InfinitePay auth failed: ${res.status}`)
    }

    const data = (await res.json()) as TokenResponse
    this.accessToken = data.access_token
    this.tokenExpiresAt = Date.now() + (data.expires_in - 60) * 1000
    return this.accessToken
  }

  private async request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await this.getToken()
    const res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options?.headers,
      },
    })

    if (!res.ok) {
      const error = await res.text()
      throw new Error(`InfinitePay error ${res.status}: ${error}`)
    }

    return res.json() as Promise<T>
  }

  async createPixCharge(params: {
    amount: number           // em centavos
    description: string
    externalId: string       // invoiceId
    customerName: string
    customerDocument: string
    expiresInMinutes?: number
  }): Promise<ChargePixResponse> {
    return this.request<ChargePixResponse>('/charges/pix', {
      method: 'POST',
      body: JSON.stringify({
        amount: params.amount,
        description: params.description,
        external_id: params.externalId,
        customer: {
          name: params.customerName,
          document: params.customerDocument,
        },
        expires_in: params.expiresInMinutes ?? 60,
      }),
    })
  }

  async createBoletoCharge(params: {
    amount: number
    description: string
    externalId: string
    customerName: string
    customerDocument: string
    dueDate: string          // YYYY-MM-DD
  }): Promise<ChargeBoletoResponse> {
    return this.request<ChargeBoletoResponse>('/charges/boleto', {
      method: 'POST',
      body: JSON.stringify({
        amount: params.amount,
        description: params.description,
        external_id: params.externalId,
        customer: {
          name: params.customerName,
          document: params.customerDocument,
        },
        due_date: params.dueDate,
      }),
    })
  }

  async createCardCharge(params: {
    amount: number
    description: string
    externalId: string
    customerName: string
    customerDocument: string
    card: {
      number: string
      holderName: string
      expMonth: string
      expYear: string
      cvv: string
    }
    installments?: number
  }): Promise<ChargeCardResponse> {
    return this.request<ChargeCardResponse>('/charges/card', {
      method: 'POST',
      body: JSON.stringify({
        amount: params.amount,
        description: params.description,
        external_id: params.externalId,
        customer: {
          name: params.customerName,
          document: params.customerDocument,
        },
        card: {
          number: params.card.number,
          holder_name: params.card.holderName,
          exp_month: params.card.expMonth,
          exp_year: params.card.expYear,
          cvv: params.card.cvv,
        },
        installments: params.installments ?? 1,
      }),
    })
  }

  async getChargeStatus(chargeId: string): Promise<ChargeStatusResponse> {
    return this.request<ChargeStatusResponse>(`/charges/${chargeId}`)
  }

  verifyWebhookSignature(payload: string, signature: string): boolean {
    const { createHmac } = require('node:crypto')
    const expected = createHmac('sha256', env.INFINITEPAY_WEBHOOK_SECRET)
      .update(payload)
      .digest('hex')
    return expected === signature
  }
}

export const infinitepay = new InfinitePayClient()
