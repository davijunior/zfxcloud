const BASE = 'https://developers.hostinger.com/api'

function token() {
  const t = process.env['HOSTINGER_API_TOKEN']
  if (!t) throw new Error('HOSTINGER_API_TOKEN não configurado')
  return t
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token()}`,
      'User-Agent': 'ZFXCloud/1.0',
    },
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Hostinger API ${path} → ${res.status}: ${body}`)
  }
  return res.json() as Promise<T>
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface HWebsite {
  domain: string
  vhost_type: 'main' | 'addon' | 'subdomain'
  is_enabled: boolean
  username: string
  client_id: number
  order_id: number
  created_at: string
  root_directory: string
  parent_domain: string | null
}

export interface HWebsiteList {
  data: HWebsite[]
  meta: { current_page: number; per_page: number; total: number }
}

export interface HDomain {
  id: number
  domain: string
  type: 'free_domain' | 'domain'
  status: string
  created_at: string
  expires_at: string | null
}

export interface HSubscription {
  id: string
  name: string
  status: string
  billing_period: number
  billing_period_unit: string
  currency_code: string
  total_price: number
  renewal_price: number
  is_auto_renewed: boolean
  created_at: string
  expires_at: string | null
  next_billing_at: string | null
}

export interface HVirtualMachine {
  id: number
  plan: string
  hostname: string
  state: string
  cpus: number
  memory: number
  disk: number
  bandwidth: number
  ipv4: Array<{ id: number; address: string; ptr: string }>
  ipv6: Array<{ id: number; address: string; ptr: string }>
  template: { id: number; name: string }
  created_at: string
  subscription_id: string
}

// ─── API calls ────────────────────────────────────────────────────────────────

export const Hostinger = {
  listWebsites(): Promise<HWebsiteList> {
    return get('/hosting/v1/websites')
  },

  listDomains(): Promise<HDomain[]> {
    return get('/domains/v1/portfolio')
  },

  listSubscriptions(): Promise<HSubscription[]> {
    return get('/billing/v1/subscriptions')
  },

  listVMs(): Promise<HVirtualMachine[]> {
    return get('/vps/v1/virtual-machines')
  },
}
