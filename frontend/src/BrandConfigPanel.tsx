import { useState } from 'react'
import { updateBrandConfig } from './api'
import type { BrandAction, BrandPolicy, BrandTone, LanguageCode } from './types'

const ALL_ACTIONS: BrandAction[] = ['reattempt', 'address', 'payment_mode', 'rto', 'opt_out']
const ALL_LANGUAGES: LanguageCode[] = ['en', 'hinglish', 'hi', 'ta']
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
      onSaved(`Saved brand policy for ${policy.brand}.`)
    } catch (err) {
      onError(err)
    } finally {
      setSavingBrand(null)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-white">Per-Brand Configuration (G2)</h2>
        <p className="text-xs text-slate-400">
          Configure tone, allowed actions, and languages per brand. STOP opt-out is always enforced.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {brands.map((policy) => {
          const draft = getDraft(policy)
          return (
            <div
              key={policy.brand}
              className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">{policy.brand}</h3>
                  <p className="text-[11px] text-slate-500">
                    {policy.is_custom ? 'Custom override' : 'Default policy'}
                  </p>
                </div>
                <select
                  value={draft.tone}
                  onChange={(e) => patchDraft(policy, { tone: e.target.value as BrandTone })}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200"
                >
                  {ALL_TONES.map((tone) => (
                    <option key={tone} value={tone}>
                      {tone.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="mb-1 text-[11px] font-medium text-slate-400 uppercase">
                  Allowed Actions
                </p>
                <div className="flex flex-wrap gap-2">
                  {ALL_ACTIONS.map((action) => (
                    <label
                      key={action}
                      className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300"
                    >
                      <input
                        type="checkbox"
                        checked={action === 'opt_out' || draft.allowed_actions.includes(action)}
                        disabled={action === 'opt_out'}
                        onChange={() => toggleAction(policy, action)}
                      />
                      {action.replace('_', ' ')}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1 text-[11px] font-medium text-slate-400 uppercase">Languages</p>
                <div className="flex flex-wrap gap-2">
                  {ALL_LANGUAGES.map((lang) => (
                    <label
                      key={lang}
                      className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300"
                    >
                      <input
                        type="checkbox"
                        checked={draft.languages.includes(lang)}
                        onChange={() => toggleLanguage(policy, lang)}
                      />
                      {lang}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingBrand === policy.brand}
                  onClick={() => void handleSave(policy)}
                  className="cursor-pointer rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-50"
                >
                  {savingBrand === policy.brand ? 'Saving...' : 'Save Policy'}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
