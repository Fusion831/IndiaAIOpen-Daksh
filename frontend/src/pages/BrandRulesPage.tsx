import { useEffect, useState } from 'react'
import { fetchBrands } from '../api'
import BrandConfigPanel from '../BrandConfigPanel'
import type { BrandPolicy } from '../types'

export default function BrandRulesPage() {
  const [brands, setBrands] = useState<BrandPolicy[]>([])
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    void fetchBrands()
      .then(setBrands)
      .catch((err) =>
        setBanner({
          kind: 'err',
          text: err instanceof Error ? err.message : 'Failed to load brand rules',
        }),
      )
  }, [])

  return (
    <div className="page-enter space-y-5">
      {banner && (
        <div
          className={`fade-in flex items-center justify-between rounded-xl border px-4 py-2.5 text-[13px] ${
            banner.kind === 'ok'
              ? 'border-emerald-500/25 bg-emerald-500/[0.08] text-emerald-200'
              : 'border-rose-500/25 bg-rose-500/[0.08] text-rose-200'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="cursor-pointer text-[12px] opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      <BrandConfigPanel
        brands={brands}
        onUpdated={(updated) =>
          setBrands((prev) =>
            prev.map((item) =>
              item.brand.toLowerCase() === updated.brand.toLowerCase() ? updated : item,
            ),
          )
        }
        onError={(err) =>
          setBanner({
            kind: 'err',
            text: err instanceof Error ? err.message : 'Failed to save brand rule',
          })
        }
        onSaved={(text) => setBanner({ kind: 'ok', text })}
      />
    </div>
  )
}
