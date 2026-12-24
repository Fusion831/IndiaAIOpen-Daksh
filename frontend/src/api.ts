import type {
  BrandConfigUpdate,
  BrandPolicy,
  HealthResponse,
  ManualActionPayload,
  OpsMetrics,
  OpsShipmentDetail,
  OpsShipmentsResponse,
  ShipmentFilters,
  WriteBackResult,
} from './types'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured')
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  if (!response.ok) {
    const body = await response.text()
    throw new Error(body || `HTTP ${response.status}`)
  }
  return (await response.json()) as T
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/health')
}

export function fetchMetrics(): Promise<OpsMetrics> {
  return requestJson<OpsMetrics>('/api/ops/metrics')
}

export function fetchShipments(filters: ShipmentFilters): Promise<OpsShipmentsResponse> {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.reason_code) params.set('reason_code', filters.reason_code)
  if (filters.brand) params.set('brand', filters.brand)
  if (filters.human_takeover) params.set('human_takeover', 'true')
  if (filters.search) params.set('search', filters.search)
  const query = params.toString()
  return requestJson<OpsShipmentsResponse>(`/api/ops/shipments${query ? `?${query}` : ''}`)
}

export function fetchShipmentDetail(
  awb: string,
  includeTms = false,
): Promise<OpsShipmentDetail> {
  const query = includeTms ? '?include_tms=true' : ''
  return requestJson<OpsShipmentDetail>(`/api/ops/shipments/${encodeURIComponent(awb)}${query}`)
}

export function syncOpenNdrs(limit = 25): Promise<{ synced: number }> {
  return requestJson<{ synced: number }>('/api/ops/sync', {
    method: 'POST',
    body: JSON.stringify({ limit }),
  })
}

export function startConversation(
  awb: string,
): Promise<{ conversation_id: string; messages: string[] }> {
  return requestJson<{ conversation_id: string; messages: string[] }>(
    `/api/ops/shipments/${encodeURIComponent(awb)}/start-conversation`,
    { method: 'POST' },
  )
}

export function setHumanTakeover(
  awb: string,
  active: boolean,
): Promise<{ awb: string; status: string; human_takeover: boolean }> {
  return requestJson(`/api/ops/shipments/${encodeURIComponent(awb)}/takeover`, {
    method: 'POST',
    body: JSON.stringify({ active }),
  })
}

export function sendMessage(
  awb: string,
  text: string,
  sender: 'ops_human' | 'customer',
): Promise<{ replies: string[] }> {
  return requestJson<{ replies: string[] }>(
    `/api/ops/shipments/${encodeURIComponent(awb)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ text, sender }),
    },
  )
}

export function sendReminder(awb: string): Promise<{ replies: string[] }> {
  return requestJson<{ replies: string[] }>(
    `/api/ops/shipments/${encodeURIComponent(awb)}/reminder`,
    { method: 'POST' },
  )
}

export function executeManualAction(
  awb: string,
  payload: ManualActionPayload,
): Promise<WriteBackResult> {
  return requestJson<WriteBackResult>(
    `/api/ops/shipments/${encodeURIComponent(awb)}/actions`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  )
}

export function fetchBrands(): Promise<BrandPolicy[]> {
  return requestJson<BrandPolicy[]>('/api/ops/brands')
}

export function updateBrandConfig(
  brand: string,
  payload: BrandConfigUpdate,
): Promise<BrandPolicy> {
  return requestJson<BrandPolicy>(`/api/ops/brands/${encodeURIComponent(brand)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}
