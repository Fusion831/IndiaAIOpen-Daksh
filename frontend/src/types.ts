export interface HealthResponse {
  status: 'ok' | 'degraded'
  environment: string
  services: {
    database: 'ok' | 'error'
  }
}

export type OpsScope = 'default' | 'all' | 'eval'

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
  masked_content: string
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
  scope?: OpsScope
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

export interface LLMQuotaStatus {
  model: string
  daily_used: number
  daily_limit: number
  daily_remaining: number | null
  daily_pct_used: number
  minute_used: number
  minute_limit: number
  minute_remaining: number | null
  daily_exhausted: boolean
  quota_date: string
  quota_timezone: string
  resets_at: string
  storage: 'postgres' | 'memory'
  updated_at: string
}

export interface ResolvedTicketBreakdownItem {
  passed: number
  total: number
  pct: number
  avg_cost_inr: number
}

export interface ResolvedTicketSummary {
  total: number
  passed: number
  failed: number
  accuracy_pct: number
  rescued_count: number
  total_cost_inr: number
  cost_per_rescued_inr: number
  median_latency_sec: number | null
  by_action: Record<string, ResolvedTicketBreakdownItem>
  by_language: Record<string, ResolvedTicketBreakdownItem>
  by_brand: Record<string, ResolvedTicketBreakdownItem>
}

export interface ResolvedTicketFacets {
  actions: string[]
  languages: string[]
  brands: string[]
}

export interface ResolvedTicketListItem {
  conversation_id: string
  awb: string
  brand: string
  reason_code: string
  language: string
  action: string
  passed: boolean
  cost_inr: number
  latency_sec: number
  shipment_status: string | null
  conv_status: string | null
  turn_count: number
  summary_line: string
}

export interface ResolvedTicketsResponse {
  items: ResolvedTicketListItem[]
  total: number
  summary: ResolvedTicketSummary
  facets: ResolvedTicketFacets
}

export interface ResolvedTicketDetail {
  conversation_id: string
  awb: string
  brand: string
  reason_code: string
  language: string
  action: string
  passed: boolean
  failure_reason: string | null
  latency_sec: number
  input_tokens: number
  output_tokens: number
  cost_inr: number
  opening_message: string
  customer_turns: string[]
  agent_replies: string[][]
  writes: Record<string, unknown>[]
  conv_status: string | null
  shipment_status: string | null
  gold: Record<string, unknown>
  summary_line: string
  prev_id: string | null
  next_id: string | null
}

export interface ResolvedTicketFilters {
  search?: string
  action?: string
  language?: string
  brand?: string
}

export interface PincodeOption {
  pincode: string
  city: string
  area: string
}

export interface PincodeCatalogResponse {
  serviceable: PincodeOption[]
  unserviceable_samples: PincodeOption[]
}

export interface PincodeCheckResponse {
  pincode: string
  valid: boolean
  serviceable: boolean
  reason: string | null
}

export interface CustomerAddress {
  line1: string
  landmark: string
  city: string
  pincode: string
}

export interface CustomerProfile {
  id: string
  slug: string | null
  title: string
  purpose: string
  customer_name: string
  phone: string | null
  preferred_language: LanguageCode
  default_reason_code: string
  brand: string
  item_name: string
  cod_amount: number
  address: Partial<CustomerAddress>
  is_preset: boolean
  created_at: string
}

export interface CustomerProfilePayload {
  title: string
  purpose: string
  customer_name: string
  phone?: string | null
  preferred_language: LanguageCode
  default_reason_code: string
  brand: string
  item_name: string
  cod_amount: number
  address: CustomerAddress
}

export interface CustomerStartRequest {
  profile_id?: string
  customer_name?: string
  phone?: string | null
  language: LanguageCode
  reason_code: string
  brand?: string
  item_name?: string
  cod_amount?: number
  address?: CustomerAddress
  awb?: string
}

export interface CustomerMessageItem {
  id: string
  role: 'customer' | 'agent' | 'ops_human' | 'system'
  content: string
  created_at: string
}

export interface CustomerConversationState {
  awb: string
  conversation_id: string
  brand: string | null
  reason_code: string | null
  language: string
  status: string
  shipment_status: string
  human_takeover: boolean
  opted_out: boolean
  reminder_count: number
  customer_name: string | null
  phone: string | null
  address: Partial<CustomerAddress>
  resumed_existing: boolean
  messages: CustomerMessageItem[]
  replies: string[]
}

export interface CustomerConversationDetailsUpdate {
  profile_id?: string
  customer_name?: string
  phone?: string | null
  address?: CustomerAddress
}

export type UserRole = 'judge' | 'ops_lead' | 'customer'

export interface AuthUser {
  id: string
  email: string
  full_name: string
  role: UserRole
  created_at: string
  last_login_at: string | null
}

export interface AuthResponse {
  token: string
  user: AuthUser
}

export interface RegisterPayload {
  email: string
  password: string
  full_name: string
  role: UserRole
}

export interface LoginPayload {
  email: string
  password: string
}

export interface SafetyPreviewResponse {
  original: string
  masked: string
  pii_detected: boolean
  redactions: string[]
  opt_out_triggered: boolean
  prohibited_promise: boolean
  detected_language: LanguageCode
}

export interface GlobalAuditEventItem {
  id: string
  awb: string
  event_type: string
  actor: string
  idempotency_key: string | null
  payload: Record<string, unknown>
  occurred_at: string
}

export interface GlobalAuditEventsResponse {
  items: GlobalAuditEventItem[]
  total: number
  event_types: string[]
  actors: string[]
}
