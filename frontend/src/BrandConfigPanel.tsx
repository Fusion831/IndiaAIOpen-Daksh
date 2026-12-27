import { useState } from 'react'
import { Save } from 'lucide-react'
import { updateBrandConfig } from './api'
import BrandAvatar from './components/BrandAvatar'
import { useLanguage } from './context/useLanguage'
import { UI_STRINGS } from './i18n'
import {
  BRAND_LANGUAGE_OPTIONS,
  getBrandActionLabel,
  getBrandToneDescription,
  getBrandToneLabel,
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
  const { language } = useLanguage()
  const strings = UI_STRINGS[language]
  const t = strings.brands
  const common = strings.common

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
      onSaved(t.savedPolicyBanner(policy.brand))
    } catch (err) {
      onError(err)
    } finally {
      setSavingBrand(null)
    }
  }

  return (
    <section className="grid gap-4 md:grid-cols-2">
      {brands.map((policy) => {
        const draft = getDraft(policy)
        const isDirty = Boolean(drafts[policy.brand])
        const isSaving = savingBrand === policy.brand
        const toneSelectId = `brand-tone-${policy.brand.toLowerCase().replace(/\s+/g, '-')}`

        return (
          <div key={policy.brand} className="rounded-lg border border-[#E5E5E0] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandAvatar brand={policy.brand} size="lg" />
                <div>
                  <h3 className="font-display text-[15px] font-semibold text-[#111113]">
                    {policy.brand}
                  </h3>
                  <p className="text-[11px] text-[#71717A]">
                    {policy.is_custom ? t.customPolicyActive : t.defaultPolicy}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={!isDirty || isSaving}
                onClick={() => void handleSave(policy)}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3 text-[12px] font-medium whitespace-nowrap text-white transition hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-[#E4E4E7] disabled:text-[#71717A]"
              >
                <Save className="h-3.5 w-3.5" />
                {isSaving ? common.saving : common.save}
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor={toneSelectId}
                  className="mb-1.5 block text-[11px] font-semibold tracking-[0.04em] text-[#52525B] uppercase"
                >
                  {t.conversationTone}
                </label>
                <select
                  id={toneSelectId}
                  name={toneSelectId}
                  value={draft.tone}
                  onChange={(e) => patchDraft(policy, { tone: e.target.value as BrandTone })}
                  className="h-9 w-full rounded-md border border-[#E5E5E0] bg-white px-3 text-[13px] text-[#111113] focus:border-[#1D4ED8] focus:outline-none"
                >
                  {ALL_TONES.map((tone) => (
                    <option key={tone} value={tone}>
                      {getBrandToneLabel(tone, language)}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[#71717A]">
                  {getBrandToneDescription(draft.tone, language)}
                </p>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold tracking-[0.04em] text-[#52525B] uppercase">
                  {t.allowedActions}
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
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? 'border-[#111113] bg-[#111113] text-white'
                            : 'border-[#E5E5E0] bg-[#F7F7F5] text-[#52525B] hover:border-[#D4D4CE] hover:text-[#111113]'
                        } ${locked ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                      >
                        {getBrandActionLabel(action, language)}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold tracking-[0.04em] text-[#52525B] uppercase">
                  {t.enabledLanguages}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {BRAND_LANGUAGE_OPTIONS.map((lang) => {
                    const active = draft.languages.includes(lang)
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => toggleLanguage(policy, lang)}
                        className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]'
                            : 'border-[#E5E5E0] bg-[#F7F7F5] text-[#52525B] hover:border-[#D4D4CE] hover:text-[#111113]'
                        }`}
                      >
                        {getLanguageLabel(lang, language)}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}
