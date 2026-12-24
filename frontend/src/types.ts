export interface HealthResponse {
  status: 'ok' | 'degraded'
  environment: string
  services: {
    database: 'ok' | 'error'
    redis: 'ok' | 'error'
  }
}

export interface OpsMetrics {
  total_shipments: number
  contacted: number
  resolved: number
  rescued: number
  rto_confirmed: number
  opted_out: number
  needs_human: number
  rescued_pct: number
  median_time_to_resolve_minutes: number | null
  total_cost_inr: number
  cost_per_rescued_inr: number
}

export interface OpsShipmentItem {
  awb: string
  ndr_id: string | null
  brand: string | null
  reason_code: string | null
  status: string
  human_takeover: boolean
  opted_out: boolean
  payment_mode: string | null
  cod_amount: number | null
  customer_name: string | null
  customer_phone_masked: string | null
  city: string | null
  pincode: string | null
  conversation_id: string | null
  conversation_status: string | null
  language: string | null
  message_count: number
  estimated_cost_inr: number
  updated_at: string
}

export interface OpsFilterFacets {
  brands: string[]
  reason_codes: string[]
  statuses: string[]
}

export interface OpsShipmentsResponse {
  items: OpsShipmentItem[]
  total: number
  facets: OpsFilterFacets
}

export interface OpsMessageItem {
  id: string
  role: 'customer' | 'agent' | 'ops_human' | 'system'
  content: string
  created_at: string
}

export interface OpsEventItem {
  id: string
  event_type: string
  actor: string
  idempotency_key: string | null
  payload: Record<string, unknown>
  occurred_at: string
}

export interface OpsShipmentDetail {
  awb: string
  ndr_id: string | null
  brand: string | null
  reason_code: string | null
  status: string
  human_takeover: boolean
  opted_out: boolean
  payment_mode: string | null
  cod_amount: number | null
  customer_name: string | null
  customer_phone_masked: string | null
  address: Record<string, unknown>
  conversation_id: string | null
  conversation_status: string | null
  language: string | null
  reminder_count: number
  estimated_cost_inr: number
  messages: OpsMessageItem[]
  local_events: OpsEventItem[]
  tms_timeline: Record<string, unknown>[] | null
}

export interface WriteBackResult {
  ok: boolean
  action: string
  awb: string
  idempotency_key: string | null
  replayed: boolean
  shipment_status: string | null
  response: Record<string, unknown> | null
  error: string | null
  recoverable: boolean
}

export interface ManualActionPayload {
  action: 'reattempt' | 'address' | 'prepaid' | 'rto' | 'opt_out'
  date?: string
  slot?: 'morning' | 'afternoon' | 'evening'
  note?: string
  line1?: string
  landmark?: string
  city?: string
  pincode?: string
  reason?: string
  override_reason?: string
}

export interface ShipmentFilters {
  status?: string
  reason_code?: string
  brand?: string
  human_takeover?: boolean
  search?: string
}

export type BrandAction = 'reattempt' | 'address' | 'payment_mode' | 'rto' | 'opt_out'
export type BrandTone = 'friendly' | 'warm_professional' | 'formal' | 'empathetic'
export type LanguageCode = 'en' | 'hinglish' | 'hi' | 'ta'

export interface BrandPolicy {
  brand: string
  tone: BrandTone
  allowed_actions: BrandAction[]
  languages: LanguageCode[]
  is_custom: boolean
}

export interface BrandConfigUpdate {
  tone: BrandTone
  allowed_actions: BrandAction[]
  languages: LanguageCode[]
}
