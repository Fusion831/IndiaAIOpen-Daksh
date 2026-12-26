import type { BrandAction, BrandTone, LanguageCode, ResolvedTicketDetail } from './types'

export type ToneDot = 'emerald' | 'amber' | 'rose' | 'slate' | 'neutral'

export interface DisplayLabel {
  label: string
  tone: ToneDot
}

export const REASON_LABELS: Record<string, string> = {
  CUSTOMER_NOT_REACHABLE: 'Customer Unreachable',
  ADDRESS_ISSUE: 'Wrong / Incomplete Address',
  COD_NOT_READY: 'Cash Not Ready',
  FUTURE_DELIVERY_REQUESTED: 'Asked for Later Date',
  CUSTOMER_REFUSED: 'Customer Refused Order',
}

export const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  hinglish: 'Hinglish',
  hi: 'Hindi',
  ta: 'Tamil',
}

export const STATUS_DISPLAY: Record<string, DisplayLabel> = {
  open: { label: 'Open', tone: 'slate' },
  reattempt: { label: 'Delivery Rescheduled', tone: 'emerald' },
  reattempt_scheduled: { label: 'Delivery Rescheduled', tone: 'emerald' },
  address_update: { label: 'Address Fixed', tone: 'emerald' },
  address_updated: { label: 'Address Fixed', tone: 'emerald' },
  prepaid: { label: 'Switched to Online Payment', tone: 'emerald' },
  prepaid_switched: { label: 'Switched to Online Payment', tone: 'emerald' },
  rto: { label: 'Return Confirmed', tone: 'amber' },
  rto_confirmed: { label: 'Return Confirmed', tone: 'amber' },
  opt_out: { label: 'Unsubscribed (STOP)', tone: 'rose' },
  opted_out: { label: 'Unsubscribed (STOP)', tone: 'rose' },
  no_reply: { label: 'Sent to Support Team', tone: 'rose' },
  needs_human: { label: 'Sent to Support Team', tone: 'rose' },
  close_politely: { label: 'Closed Politely', tone: 'neutral' },
  closed_politely: { label: 'Closed Politely', tone: 'neutral' },
  no_promise: { label: 'Declined Discount / Refund', tone: 'slate' },
  redirect: { label: 'Kept on Delivery Topic', tone: 'neutral' },
}

export const EVENT_LABELS: Record<string, string> = {
  ndr_received: 'Delivery issue received',
  conversation_started: 'Conversation started',
  message_sent: 'Assistant replied',
  message_received: 'Customer replied',
  reminder_sent: 'Sent 1 reminder',
  human_escalation: 'Handed over to support team',
  human_takeover_started: 'Support agent took over',
  human_takeover_ended: 'Returned chat to assistant',
  manual_override: 'Support agent updated delivery',
  pincode_checked: 'Checked pincode serviceability',
  validation_failed: 'Blocked unsafe or invalid update',
  stop_intercepted: 'Customer requested STOP',
  write_attempted: 'Sending update to delivery system',
  write_succeeded: 'Delivery system updated',
  write_failed: 'Delivery system update failed',
}

export const BRAND_ACTION_LABELS: Record<BrandAction, string> = {
  reattempt: 'Reschedule delivery',
  address: 'Update address',
  payment_mode: 'Switch to online payment',
  rto: 'Confirm return',
  opt_out: 'Unsubscribe (always on)',
}

export const BRAND_TONE_LABELS: Record<BrandTone, string> = {
  friendly: 'Friendly',
  warm_professional: 'Warm & Professional',
  formal: 'Formal',
  empathetic: 'Empathetic',
}

export const BRAND_TONE_DESCRIPTIONS: Record<BrandTone, string> = {
  friendly: 'Upbeat, conversational replies for younger D2C audiences.',
  warm_professional: 'Balanced, courteous tone suitable for most brands.',
  formal: 'Crisp and polite communication with minimal casual phrasing.',
  empathetic: 'Extra patience and reassurance during delivery frustrations.',
}

export const BRAND_LANGUAGE_OPTIONS: LanguageCode[] = ['en', 'hinglish', 'hi', 'ta']

export const BRAND_COLORS: Record<string, { bg: string; text: string; ring: string }> = {
  Bewakoof: { bg: 'bg-[#26231B]', text: 'text-[#E7C67A]', ring: 'border-[#3E3727]' },
  Mamaearth: { bg: 'bg-[#17261E]', text: 'text-[#86DFB2]', ring: 'border-[#253D30]' },
  Plum: { bg: 'bg-[#251E22]', text: 'text-[#D6B4C6]', ring: 'border-[#3A2E35]' },
  Snitch: { bg: 'bg-[#1B222A]', text: 'text-[#9EC5E6]', ring: 'border-[#2A3542]' },
  boAt: { bg: 'bg-[#281B1D]', text: 'text-[#F0A3A8]', ring: 'border-[#40292D]' },
  Wakefit: { bg: 'bg-[#1C2026]', text: 'text-[#CBD5E1]', ring: 'border-[#2E3440]' },
  'Sugar Cosmetics': { bg: 'bg-[#261D20]', text: 'text-[#E5B0C0]', ring: 'border-[#3D2D33]' },
  'Lenskart Lite': { bg: 'bg-[#192324]', text: 'text-[#96D0D6]', ring: 'border-[#28383A]' },
  'Bombay Shaving Co': { bg: 'bg-[#25201B]', text: 'text-[#DDB995]', ring: 'border-[#3D332A]' },
  'The Souled Store': { bg: 'bg-[#1F2126]', text: 'text-[#CBD2DC]', ring: 'border-[#323640]' },
}

export function getReasonLabel(code: string | null | undefined): string {
  if (!code) return 'Delivery Issue'
  return REASON_LABELS[code] ?? code.replace(/_/g, ' ')
}

export function getLanguageLabel(code: string | null | undefined): string {
  if (!code) return 'English'
  return LANGUAGE_LABELS[code] ?? code
}

export function getStatusDisplay(code: string | null | undefined): DisplayLabel {
  if (!code) return { label: 'Open', tone: 'neutral' }
  return STATUS_DISPLAY[code] ?? { label: code.replace(/_/g, ' '), tone: 'neutral' }
}

export function getEventLabel(code: string): string {
  return EVENT_LABELS[code] ?? code.replace(/_/g, ' ')
}

export interface TranscriptItem {
  id: string
  kind: 'agent' | 'customer' | 'system'
  text: string
  tag?: string
}

export function buildTranscriptItems(ticket: ResolvedTicketDetail): TranscriptItem[] {
  const items: TranscriptItem[] = []
  if (ticket.opening_message) {
    items.push({
      id: 'opening',
      kind: 'agent',
      text: ticket.opening_message,
      tag: 'Introduction',
    })
  }

  if (ticket.action === 'no_reply' && ticket.customer_turns.length === 0) {
    items.push({
      id: 'no-reply-wait',
      kind: 'system',
      text: 'Customer did not reply to the opening message',
    })
    const reminder = ticket.agent_replies[0]?.[0]
    if (reminder) {
      items.push({
        id: 'reminder-1',
        kind: 'agent',
        text: reminder,
        tag: '1 Reminder Sent',
      })
    }
    items.push({
      id: 'no-reply-handoff',
      kind: 'system',
      text: 'No response after 1 reminder — handed over to the support team',
    })
    return items
  }

  const totalSteps = Math.max(ticket.customer_turns.length, ticket.agent_replies.length)
  for (let i = 0; i < totalSteps; i += 1) {
    const customerText = ticket.customer_turns[i]
    if (customerText !== undefined) {
      items.push({
        id: `c-${i}`,
        kind: 'customer',
        text: customerText,
      })
    }
    const replies = ticket.agent_replies[i] ?? []
    replies.forEach((reply, j) => {
      items.push({
        id: `a-${i}-${j}`,
        kind: 'agent',
        text: reply,
      })
    })
  }

  if (ticket.action === 'opt_out') {
    items.push({
      id: 'opt-out-done',
      kind: 'system',
      text: 'Unsubscribed immediately — further messages are permanently blocked',
    })
  } else if (ticket.shipment_status === 'reattempt_scheduled') {
    items.push({
      id: 'outcome-reattempt',
      kind: 'system',
      text: 'Delivery system updated: new delivery slot booked',
    })
  } else if (ticket.shipment_status === 'address_updated') {
    items.push({
      id: 'outcome-address',
      kind: 'system',
      text: 'Delivery system updated: verified address saved',
    })
  } else if (ticket.shipment_status === 'prepaid_switched') {
    items.push({
      id: 'outcome-prepaid',
      kind: 'system',
      text: 'Delivery system updated: online payment link sent',
    })
  } else if (ticket.shipment_status === 'rto_confirmed') {
    items.push({
      id: 'outcome-rto',
      kind: 'system',
      text: 'Delivery system updated: return to sender confirmed',
    })
  } else if (ticket.conv_status === 'closed_politely') {
    items.push({
      id: 'outcome-closed',
      kind: 'system',
      text: 'Conversation closed politely without escalation',
    })
  }

  return items
}
