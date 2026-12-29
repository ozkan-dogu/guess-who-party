import { CATEGORIES, getCategory } from '../data/deck'
import { CardFace } from './CardFace'

interface CategoryPreviewProps {
  categoryId: string
  onSelectCategory: (id: string) => void
  onClose: () => void
}

/** Oyuna girmeden bir kategorideki tüm kartları gösterir; üstteki sekmelerle kategoriler arasında gezilir. */
export function CategoryPreview({ categoryId, onSelectCategory, onClose }: CategoryPreviewProps) {
  const category = getCategory(categoryId) ?? CATEGORIES[0]
  return (
    <div className="safe-area fixed inset-0 z-50 flex flex-col bg-[#0b2018]/95 backdrop-blur-sm motion-safe:animate-pop">
      <div className="flex items-center gap-2 p-3">
        <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCategory(c.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold whitespace-nowrap ${
                c.id === category.id ? 'bg-amber-300 text-amber-950' : 'bg-white/10'
              }`}
            >
              {c.icon} {c.name}
            </button>
          ))}
        </div>
        <button type="button" onClick={onClose} className="shrink-0 rounded-full bg-amber-50 px-4 py-1.5 text-sm font-bold text-amber-950">
          Kapat
        </button>
      </div>

      <p className="px-4 text-sm text-amber-100/70">
        {category.icon} <b className="text-white">{category.name}</b> · {category.cards.length} kart
        {category.cards.length > 24 && ' · her turda bunlardan rastgele 24 tanesi gelir'}
      </p>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-3">
          {category.cards.map((card) => (
            <div key={card.id} className="aspect-[5/6]">
              <CardFace card={card} emojiClass="text-4xl" nameClass="text-[11px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
