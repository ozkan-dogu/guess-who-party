import { boardColumns, getCard } from '../data/deck'
import { CardFace } from './CardFace'

interface GameBoardProps {
  cardIds: string[]
  closed: Set<string>
  onToggle: (cardId: string) => void
  /** Sıra bende: raflar parlar. */
  glow?: boolean
  className?: string
}

// Arka raflar biraz küçük: kademeli ıstakaya yukarıdan bakıyormuş hissi.
const ROW_SCALES = [0.9, 0.95, 1]

/**
 * Kademeli ıstaka. Kartlar rafların üstünde dik durur; dokununca geriye devrilir,
 * tekrar dokununca yaylanarak kalkar.
 */
export function GameBoard({ cardIds, closed, onToggle, glow = false, className = '' }: GameBoardProps) {
  const cols = boardColumns(cardIds.length)
  const rows = [0, 1, 2].map((r) => cardIds.slice(r * cols, (r + 1) * cols))

  return (
    <div className={`flex flex-col ${className}`}>
      {rows.map((row, r) => (
        <div
          key={r}
          className="relative flex min-h-0 flex-1 items-end justify-center"
          style={{ transform: `scale(${ROW_SCALES[r]})`, transformOrigin: '50% 100%' }}
        >
          <div className="relative z-10 flex h-full w-full items-end justify-center gap-[0.9vw] px-[2%] pb-[1.2dvh]">
            {row.map((id) => {
              const card = getCard(id)
              if (!card) return null
              const knocked = closed.has(id)
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={knocked}
                  aria-label={`${card.name}${knocked ? ' (devrik)' : ''}`}
                  onClick={() => {
                    navigator.vibrate?.(8)
                    onToggle(id)
                  }}
                  className="rack-card relative aspect-[5/6] h-full max-h-full min-w-0 shrink outline-none"
                >
                  <div className="face h-full w-full">
                    <CardFace
                      card={card}
                      emojiClass="text-[length:min(8dvh,4.2vw)]"
                      nameClass="text-[length:clamp(8px,2.6dvh,14px)]"
                    />
                  </div>
                </button>
              )
            })}
          </div>
          <div className={`shelf absolute inset-x-[1%] bottom-0 h-[1.7dvh] rounded-md ${glow ? 'shelf-glow' : ''}`} />
        </div>
      ))}
    </div>
  )
}
