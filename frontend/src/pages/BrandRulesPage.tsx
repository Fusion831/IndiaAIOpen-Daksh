import { useEffect, useState } from 'react'
import { fetchBrands } from '../api'
import BrandConfigPanel from '../BrandConfigPanel'
import { useLanguage } from '../context/useLanguage'
import { UI_STRINGS } from '../i18n'
import type { BrandPolicy } from '../types'

export default function BrandRulesPage() {
  const { language } = useLanguage()
  const strings = UI_STRINGS[language]
  const t = strings.brands
  const common = strings.common

  const [brands, setBrands] = useState<BrandPolicy[]>([])
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    void fetchBrands()
      .then(setBrands)
      .catch((err) =>
        setBanner({
          kind: 'err',
          text: err instanceof Error ? err.message : t.loadError,
        }),
      )
  }, [t.loadError])

  return (
    <div className="page-enter space-y-4">
      {banner && (
        <div
          className={`fade-in flex items-center justify-between rounded-md border px-4 py-2 text-[12px] ${
            banner.kind === 'ok'
              ? 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]'
              : 'border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="cursor-pointer font-medium opacity-75 hover:opacity-100"
          >
            {common.dismiss}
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
            text: err instanceof Error ? err.message : t.saveError,
          })
        }
        onSaved={(text) => setBanner({ kind: 'ok', text })}
      />
    </div>
  )
}
