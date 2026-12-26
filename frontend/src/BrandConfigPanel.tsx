import { useState } from 'react'
import { Save } from 'lucide-react'
import { updateBrandConfig } from './api'
import BrandAvatar from './components/BrandAvatar'
import FocusCard from './components/FocusCard'
import {
  BRAND_ACTION_LABELS,
  BRAND_LANGUAGE_OPTIONS,
  BRAND_TONE_DESCRIPTIONS,
  BRAND_TONE_LABELS,
  getLanguageLabel,
} from './labels'
import type { BrandAction, BrandPolicy, BrandTone, LanguageCode } from './types'

const ALL_ACTIONS: BrandAction[] = ['reattempt', 'address', 'payment_mode', 'rto', 'opt_out']
const ALL_TONES: BrandTone[] = ['friendly', 'warm_professional', 'formal', 'empathetic']

interface BrandConfigPanelProps {
  brands: BrandPolicy[]
  onUpdated: (updated: BrandPolicy) => void
  onError: (err: unknown) => void
  onSaved: (text: string) => void
}

export default function BrandConfigPanel({
  brands,
  onUpdated,
  onError,
  onSaved,
}: BrandConfigPanelProps) {
  const [savingBrand, setSavingBrand] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, BrandPolicy>>({})

  const getDraft = (policy: BrandPolicy) => drafts[policy.brand] ?? policy

  const patchDraft = (policy: BrandPolicy, patch: Partial<BrandPolicy>) => {
    const current = getDraft(policy)
    setDrafts((prev) => ({
      ...prev,
      [policy.brand]: { ...current, ...patch },
    }))
  }

  const toggleAction = (policy: BrandPolicy, action: BrandAction) => {
    if (action === 'opt_out') return
    const current = getDraft(policy)
    const exists = current.allowed_actions.includes(action)
    const next = exists
      ? current.allowed_actions.filter((a) => a !== action)
      : [...current.allowed_actions, action]
    patchDraft(policy, { allowed_actions: next })
  }

  const toggleLanguage = (policy: BrandPolicy, lang: LanguageCode) => {
    const current = getDraft(policy)
    const exists = current.languages.includes(lang)
    if (exists && current.languages.length === 1) return
    const next = exists
      ? current.languages.filter((l) => l !== lang)
      : [...current.languages, lang]
    patchDraft(policy, { languages: next })
  }

  const handleSave = async (policy: BrandPolicy) => {
    const draft = getDraft(policy)
    setSavingBrand(policy.brand)
    try {
      const updated = await updateBrandConfig(policy.brand, {
        tone: draft.tone,
        allowed_actions: draft.allowed_actions,
        languages: draft.languages,
      })
      onUpdated(updated)
      setDrafts((prev) => {
        const copy = { ...prev }
        delete copy[policy.brand]
        return copy
      })
      onSaved(`Saved rules for ${policy.brand}.`)
    } catch (err) {
      onError(err)
    } finally {
      setSavingBrand(null)
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#F3F4F6]">
          Brand Rules
        </h2>
        <p className="mt-1 text-[13px] text-[#9CA3AF]">
          Set conversation tone, languages, and allowed actions per brand. Unsubscribe (STOP) is
          always enabled for compliance.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {brands.map((policy) => {
          const draft = getDraft(policy)
          const isDirty = Boolean(drafts[policy.brand])
          const isSaving = savingBrand === policy.brand

          return (
            <FocusCard key={policy.brand} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BrandAvatar brand={policy.brand} size="lg" />
                  <div>
                    <h3 className="font-display text-[15px] font-semibold text-[#F3F4F6]">
                      {policy.brand}
                    </h3>
                    <p className="text-[11px] text-[#7D8596]">
                      {policy.is_custom ? 'Custom rule active' : 'Default policy'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!isDirty || isSaving}
                  onClick={() => void handleSave(policy)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#F3F4F6] px-3 py-1.5 text-[12px] font-medium text-[#0A0B0E] transition hover:bg-white disabled:cursor-not-allowed disabled:bg-[#232730] disabled:text-[#7D8596]"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.06em] text-[#9CA3AF] uppercase">
                    Conversation Tone
                  </label>
                  <select
                    value={draft.tone}
                    onChange={(e) => patchDraft(policy, { tone: e.target.value as BrandTone })}
                    className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                  >
                    {ALL_TONES.map((tone) => (
                      <option key={tone} value={tone}>
                        {BRAND_TONE_LABELS[tone]}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-[#7D8596]">
                    {BRAND_TONE_DESCRIPTIONS[draft.tone]}
                  </p>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold tracking-[0.06em] text-[#9CA3AF] uppercase">
                    Allowed Actions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_ACTIONS.map((action) => {
                      const active = draft.allowed_actions.includes(action)
                      const locked = action === 'opt_out'
                      return (
                        <button
                          key={action}
                          type="button"
                          disabled={locked}
                          onClick={() => toggleAction(policy, action)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? 'border-[#3A404D] bg-[#1C2028] text-[#F3F4F6]'
                              : 'border-[#232730] bg-[#0A0B0E] text-[#7D8596] hover:border-[#3A404D] hover:text-[#E5E7EB]'
                          } ${locked ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'}`}
                        >
                          {BRAND_ACTION_LABELS[action]}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold tracking-[0.06em] text-[#9CA3AF] uppercase">
                    Enabled Languages
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {BRAND_LANGUAGE_OPTIONS.map((lang) => {
                      const active = draft.languages.includes(lang)
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => toggleLanguage(policy, lang)}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? 'border-[#1E4433] bg-[#0F241A] text-[#6EE7B7]'
                              : 'border-[#232730] bg-[#0A0B0E] text-[#7D8596] hover:border-[#3A404D] hover:text-[#E5E7EB]'
                          }`}
                        >
                          {getLanguageLabel(lang)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </FocusCard>
          )
        })}
      </div>
    </section>
  )
}
