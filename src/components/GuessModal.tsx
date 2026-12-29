import { useState } from 'react'
import { boardColumns, getCard } from '../data/deck'
import { CardFace } from './CardFace'

interface GuessModalProps {
  cardIds: string[]
  closed: Set<string>
  busy: boolean
  onCancel: () => void
  onConfirm: (cardId: string) => void
}

/** İki adımlı tahmin: önce kart seç, sonra onayla (yanlış dokunuşla tahmin gitmesin). */
export function GuessModal({ cardIds, closed, busy, onCancel, onConfirm }: GuessModalProps) {
  const [selected, setSelected] = useState<string | null>(null)
  const selectedCard = getCard(selected)

  return (
    <div className="safe-area fixed inset-0 z-40 flex flex-col bg-[#0b2018]/90 backdrop-blur-sm motion-safe:animate-pop">
      <div className="flex min-h-0 flex-1 flex-col gap-[1.5dvh] p-[2dvh]">
        <div className="flex items-center justify-between">
          <h2 className="text-[length:clamp(14px,5dvh,24px)] font-black">🎯 Kartın hangisi?</h2>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-white/20 bg-white/10 px-4 py-[1dvh] text-[length:clamp(11px,3.4dvh,16px)] font-bold active:scale-95"
          >
            Vazgeç
          </button>
        </div>

        <div
          className="grid min-h-0 flex-1 grid-rows-3 gap-[1.2dvh]"
          style={{ gridTemplateColumns: `repeat(${boardColumns(cardIds.length)}, minmax(0, 1fr))` }}
        >
          {cardIds.map((id) => {
            const card = getCard(id)
            if (!card) return null
            const isSelected = card.id === selected
            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelected(card.id)}
                className={`min-h-0 min-w-0 rounded-xl transition ${isSelected ? 'z-10 scale-105 ring-4 ring-amber-300' : ''} ${
                  closed.has(card.id) && !isSelected ? 'opacity-35' : ''
                }`}
              >
                <CardFace
                  card={card}
                  emojiClass="text-[length:min(8dvh,4.2vw)]"
                  nameClass="text-[length:clamp(7px,2.4dvh,12px)]"
                />
              </button>
            )
          })}
        </div>

        <div className="flex items-center justify-end gap-3">
          <p className="mr-auto text-[length:clamp(10px,3dvh,14px)] text-slate-400">Yanlış tahminde sıra geçer.</p>
          <button
            type="button"
            disabled={!selected || busy}
            onClick={() => selected && onConfirm(selected)}
            className="rounded-xl bg-amber-300 px-5 py-[1.4dvh] text-[length:clamp(12px,3.6dvh,17px)] font-extrabold text-slate-900 transition active:scale-95 disabled:opacity-40"
          >
            {busy ? 'Gönderiliyor…' : selectedCard ? `Tahmin et: ${selectedCard.emoji} ${selectedCard.name}` : 'Bir kart seç'}
          </button>
        </div>
      </div>
    </div>
  )
}
