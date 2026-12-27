import type {
  AuthResponse,
  AuthUser,
  BrandConfigUpdate,
  BrandPolicy,
  CustomerConversationDetailsUpdate,
  CustomerConversationState,
  CustomerProfile,
  CustomerProfilePayload,
  CustomerStartRequest,
  GlobalAuditEventsResponse,
  HealthResponse,
  LLMQuotaStatus,
  LoginPayload,
  ManualActionPayload,
  OpsMetrics,
  OpsScope,
  OpsShipmentDetail,
  OpsShipmentsResponse,
  PincodeCatalogResponse,
  PincodeCheckResponse,
  RegisterPayload,
  ResolvedTicketDetail,
  ResolvedTicketFilters,
  ResolvedTicketsResponse,
  SafetyPreviewResponse,
  ShipmentFilters,
  WriteBackResult,
} from './types'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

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

export function fetchMetrics(scope: OpsScope = 'default'): Promise<OpsMetrics> {
  const query = scope !== 'default' ? `?scope=${encodeURIComponent(scope)}` : ''
  return requestJson<OpsMetrics>(`/api/ops/metrics${query}`)
}

export function fetchShipments(filters: ShipmentFilters): Promise<OpsShipmentsResponse> {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.reason_code) params.set('reason_code', filters.reason_code)
  if (filters.brand) params.set('brand', filters.brand)
  if (filters.human_takeover) params.set('human_takeover', 'true')
  if (filters.search) params.set('search', filters.search)
  if (filters.scope && filters.scope !== 'default') params.set('scope', filters.scope)
  const query = params.toString()
  return requestJson<OpsShipmentsResponse>(`/api/ops/shipments${query ? `?${query}` : ''}`)
}

export function fetchShipmentDetail(
  awb: string,
  includeTms = false,
  scope: OpsScope = 'default',
): Promise<OpsShipmentDetail> {
  const params = new URLSearchParams()
  if (includeTms) params.set('include_tms', 'true')
  if (scope !== 'default') params.set('scope', scope)
  const query = params.toString()
  return requestJson<OpsShipmentDetail>(
    `/api/ops/shipments/${encodeURIComponent(awb)}${query ? `?${query}` : ''}`,
  )
}

export function syncOpenNdrs(limit = 25): Promise<{ synced: number }> {
  return requestJson<{ synced: number }>('/api/ops/sync', {
    method: 'POST',
    body: JSON.stringify({ limit }),
  })
}

export function startConversation(awb: string): Promise<{ conversation_id: string; replies: string[] }> {
  return requestJson<{ conversation_id: string; replies: string[] }>(
    `/api/ops/shipments/${encodeURIComponent(awb)}/start-conversation`,
    { method: 'POST' },
  )
}

export function setHumanTakeover(
  awb: string,
  active: boolean,
): Promise<{ awb: string; human_takeover: boolean }> {
  return requestJson<{ awb: string; human_takeover: boolean }>(
    `/api/ops/shipments/${encodeURIComponent(awb)}/takeover`,
    {
      method: 'POST',
      body: JSON.stringify({ active }),
    },
  )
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

export function fetchLlmQuota(): Promise<LLMQuotaStatus> {
  return requestJson<LLMQuotaStatus>('/api/ops/llm-quota')
}

export function calibrateLlmQuota(dailyUsed: number): Promise<LLMQuotaStatus> {
  return requestJson<LLMQuotaStatus>('/api/ops/llm-quota', {
    method: 'PUT',
    body: JSON.stringify({ daily_used: dailyUsed }),
  })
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

export function fetchResolvedTickets(
  filters: ResolvedTicketFilters = {},
): Promise<ResolvedTicketsResponse> {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.action) params.set('action', filters.action)
  if (filters.language) params.set('language', filters.language)
  if (filters.brand) params.set('brand', filters.brand)
  params.set('limit', '300')
  return requestJson<ResolvedTicketsResponse>(`/api/ops/resolved-tickets?${params.toString()}`)
}

export function fetchResolvedTicketDetail(ticketId: string): Promise<ResolvedTicketDetail> {
  return requestJson<ResolvedTicketDetail>(
    `/api/ops/resolved-tickets/${encodeURIComponent(ticketId)}`,
  )
}

export function fetchPincodeCatalog(): Promise<PincodeCatalogResponse> {
  return requestJson<PincodeCatalogResponse>('/api/customer/pincodes')
}

export function checkCustomerPincode(pincode: string): Promise<PincodeCheckResponse> {
  return requestJson<PincodeCheckResponse>(
    `/api/customer/pincodes/${encodeURIComponent(pincode)}`,
  )
}

export function fetchCustomerProfiles(): Promise<CustomerProfile[]> {
  return requestJson<CustomerProfile[]>('/api/customer/profiles')
}

export function createCustomerProfile(
  payload: CustomerProfilePayload,
): Promise<CustomerProfile> {
  return requestJson<CustomerProfile>('/api/customer/profiles', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateCustomerProfile(
  profileId: string,
  payload: CustomerProfilePayload,
): Promise<CustomerProfile> {
  return requestJson<CustomerProfile>(
    `/api/customer/profiles/${encodeURIComponent(profileId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
}

export function deleteCustomerProfile(profileId: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(
    `/api/customer/profiles/${encodeURIComponent(profileId)}`,
    { method: 'DELETE' },
  )
}

export function startCustomerConversation(
  payload: CustomerStartRequest,
): Promise<CustomerConversationState> {
  return requestJson<CustomerConversationState>('/api/customer/conversations/start', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchCustomerConversation(awb: string): Promise<CustomerConversationState> {
  return requestJson<CustomerConversationState>(
    `/api/customer/conversations/${encodeURIComponent(awb)}`,
  )
}

export function updateCustomerConversationDetails(
  awb: string,
  payload: CustomerConversationDetailsUpdate,
): Promise<CustomerConversationState> {
  return requestJson<CustomerConversationState>(
    `/api/customer/conversations/${encodeURIComponent(awb)}/details`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  )
}

export function sendCustomerPortalMessage(
  awb: string,
  text: string,
): Promise<CustomerConversationState> {
  return requestJson<CustomerConversationState>(
    `/api/customer/conversations/${encodeURIComponent(awb)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ text }),
    },
  )
}

export function sendCustomerPortalReminder(awb: string): Promise<CustomerConversationState> {
  return requestJson<CustomerConversationState>(
    `/api/customer/conversations/${encodeURIComponent(awb)}/reminder`,
    { method: 'POST' },
  )
}

export function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchCurrentUser(token: string): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function logoutUser(token: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function previewSafety(text: string): Promise<SafetyPreviewResponse> {
  return requestJson<SafetyPreviewResponse>('/api/ops/safety/preview', {
    method: 'POST',
    body: JSON.stringify({ text }),
  })
}

export function fetchAuditEvents(filters: {
  awb?: string
  event_type?: string
  actor?: string
  limit?: number
} = {}): Promise<GlobalAuditEventsResponse> {
  const params = new URLSearchParams()
  if (filters.awb) params.set('awb', filters.awb)
  if (filters.event_type) params.set('event_type', filters.event_type)
  if (filters.actor) params.set('actor', filters.actor)
  if (filters.limit) params.set('limit', String(filters.limit))
  const query = params.toString()
  return requestJson<GlobalAuditEventsResponse>(`/api/ops/events${query ? `?${query}` : ''}`)
}

export function evalStartConversation(
  awb: string,
  tmsApiKey: string,
): Promise<{ conversation_id: string; messages: { text: string }[] }> {
  return requestJson<{ conversation_id: string; messages: { text: string }[] }>(
    '/api/eval/conversations',
    {
      method: 'POST',
      body: JSON.stringify({ awb, tms_api_key: tmsApiKey }),
    },
  )
}

export function evalSendMessage(
  conversationId: string,
  text: string,
): Promise<{ messages: { text: string }[] }> {
  return requestJson<{ messages: { text: string }[] }>(
    `/api/eval/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ text }),
    },
  )
}
