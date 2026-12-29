import { useState } from 'react'
import { BOARD_SIZE, buildPool, CATEGORIES, DEFAULT_CATEGORY_ID } from '../data/deck'
import { CategoryPreview } from './CategoryPreview'

interface CategoryPickerProps {
  selected: string[]
  /** Host (ya da host düştüyse herkes) değiştirebilir; diğerleri sadece görür. */
  editable: boolean
  onChange: (categoryIds: string[]) => void
}

export function CategoryPicker({ selected, editable, onChange }: CategoryPickerProps) {
  const [preview, setPreview] = useState<string | null>(null)
  const chosen = new Set(selected)
  const allSelected = CATEGORIES.every((c) => chosen.has(c.id))
  const poolSize = buildPool(selected).length
  const boardSize = Math.min(BOARD_SIZE, poolSize)

  function toggle(id: string) {
    const next = new Set(chosen)
    if (next.has(id)) {
      if (next.size === 1) return // en az bir kategori kalmalı
      next.delete(id)
    } else {
      next.add(id)
    }
    onChange(CATEGORIES.filter((c) => next.has(c.id)).map((c) => c.id))
  }

  const summary =
    poolSize > boardSize
      ? `${selected.length > 1 ? 'Karışık: ' : ''}${poolSize} karttan her tur rastgele ${boardSize} kart`
      : `Board: ${boardSize} kart`

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-300">Kategoriler</p>
        {editable && (
          <button
            type="button"
            onClick={() => onChange(allSelected ? [DEFAULT_CATEGORY_ID] : CATEGORIES.map((c) => c.id))}
            className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold active:scale-95"
          >
            {allSelected ? 'Seçimi temizle' : '🎲 Karışık Kaos (hepsi)'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
        {CATEGORIES.map((c) => {
          const isOn = chosen.has(c.id)
          return (
            <div key={c.id} className="relative">
            <button
              type="button"
              disabled={!editable}
              aria-pressed={isOn}
              onClick={() => toggle(c.id)}
              className={`relative flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 pt-2 pb-1 text-center transition active:scale-95 disabled:active:scale-100 ${
                isOn ? 'bg-amber-300 text-slate-900 shadow-lg shadow-amber-500/20' : 'bg-white/10 text-white'
              } ${!editable && !isOn ? 'opacity-40' : ''}`}
            >
              {isOn && (
                <span className="absolute top-0.5 left-0.5 grid size-4 place-items-center rounded bg-slate-900 text-xs font-black text-amber-300">
                  ✓
                </span>
              )}
              <span className="text-2xl leading-none" aria-hidden>
                {c.icon}
              </span>
              <span className="line-clamp-2 text-[10px] leading-tight font-extrabold">{c.name}</span>
              <span className={`text-[10px] font-bold ${isOn ? 'text-slate-700' : 'text-slate-400'}`}>
                {c.cards.length} kart
              </span>
            </button>
            {/* Kartları önizle: herkes kullanabilir */}
            <button
              type="button"
              aria-label={`${c.name} kartlarını gör`}
              onClick={() => setPreview(c.id)}
              className="absolute top-0.5 right-0.5 grid size-5 place-items-center rounded-full bg-slate-900/80 text-xs text-white shadow active:scale-90"
            >
              👁
            </button>
            </div>
          )
        })}
      </div>

      <p className="text-center text-xs text-slate-400">
        {summary} · kartları görmek için 👁
      </p>

      {preview && <CategoryPreview categoryId={preview} onSelectCategory={setPreview} onClose={() => setPreview(null)} />}
    </div>
  )
}
