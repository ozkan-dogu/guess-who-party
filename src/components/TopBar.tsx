import { useMemo } from 'react'
import { getCard } from '../data/deck'
import { isOnline } from '../lib/hooks'
import type { OnlineMap, Player } from '../lib/types'
import { Avatar } from './Avatar'
import { CardFace } from './CardFace'

interface TopBarProps {
  ids: string[]
  players: Record<string, Player>
  currentId: string | null
  online: OnlineMap
  /** Board'daki kart sayısı (mini ıstaka için). */
  total: number
  canSkip: boolean
  busy: boolean
  onSkip: () => void
  className?: string
}

/** Oyuncu id'sinden sabit, rastgele görünen bir sıra (aynı oyuncu hep aynı deseni alır). */
function seededOrder(seed: string, length: number): number[] {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  const order = Array.from({ length }, (_, i) => i)
  for (let i = length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
    const j = h % (i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

/**
 * Rakibin ıstakası uzaktan: kart arkaları. Kaç kart devirdiği görünür; hangi kartlar olduğu görünmez
 * (devrik pozisyonlar oyuncuya özel karıştırılmış, board sırasıyla eşleşmez).
 */
function MiniRack({ seed, total, knocked }: { seed: string; total: number; knocked: number }) {
  const order = useMemo(() => seededOrder(seed, total), [seed, total])
  const down = new Set(order.slice(0, knocked))
  const perRow = Math.ceil(total / 2)
  return (
    <div className="flex flex-col gap-[0.5dvh]">
      {[0, 1].map((r) => (
        <div key={r} className="relative flex items-end gap-[2px] pb-[0.4dvh]">
          {Array.from({ length: Math.min(perRow, total - r * perRow) }, (_, i) => {
            const idx = r * perRow + i
            return <span key={idx} data-down={down.has(idx)} className="mini-card h-[2.6dvh] flex-1 rounded-[2px]" />
          })}
          <span className="shelf absolute inset-x-0 bottom-0 h-[0.5dvh] rounded-sm" />
        </div>
      ))}
    </div>
  )
}

/** Masanın karşı tarafı: diğer oyuncular, alınlarındaki kart ve uzaktan ıstakaları. */
export function TopBar({ ids, players, currentId, online, total, canSkip, busy, onSkip, className = '' }: TopBarProps) {
  return (
    <div className={`flex items-end justify-center gap-[3vw] px-[2vw] ${className}`}>
      {ids.map((id) => {
        const p = players[id]
        const card = getCard(p.assignedCardId)
        const isTurn = id === currentId
        const offline = !isOnline(online, id)
        const knocked = Math.min(p.knocked, total)
        const done = p.outcome !== null
        return (
          <div
            key={id}
            className={`relative flex h-full max-w-[34vw] min-w-0 flex-1 items-end gap-[1.2vw] ${offline || done ? 'opacity-60' : ''}`}
          >
            {isTurn && (
              <>
                {/* Sırası gelen oyuncunun üstünde ışık ve zıplayan ok */}
                <div className="pointer-events-none absolute -inset-x-[1vw] inset-y-0 rounded-[3dvh] bg-[radial-gradient(ellipse_at_30%_60%,rgb(252_211_77/0.35),transparent_70%)] motion-safe:animate-pulse" />
                <span className="absolute top-0 left-[min(7dvh,5vw)] z-20 -translate-x-1/2 text-[length:min(5dvh,3.5vw)] leading-none text-amber-300 drop-shadow motion-safe:animate-bob">
                  ▼
                </span>
              </>
            )}

            <div className="relative z-10 flex shrink-0 flex-col items-center">
              {/* Alnına yapışık kart */}
              <div className="z-10 -mb-[2.2dvh] aspect-[4/5] h-[15dvh] -rotate-6">
                {card ? (
                  <CardFace
                    card={card}
                    emojiClass="text-[length:min(6.5dvh,4vw)]"
                    nameClass="text-[length:clamp(7px,2.1dvh,11px)]"
                  />
                ) : (
                  <div className="h-full w-full rounded-[0.9dvh] border border-dashed border-white/30" />
                )}
              </div>
              <Avatar
                player={p}
                offline={offline}
                className={`w-[min(13dvh,8.5vw)] text-[length:min(8dvh,5.5vw)] ${isTurn ? 'ring-4 !ring-amber-300' : ''}`}
              />
              {done && (
                // Tahmin etti: tur bitene kadar sırası gelmeyecek
                <span
                  className={`absolute -right-[1dvh] bottom-0 z-20 rounded-full px-[0.8dvh] text-[length:clamp(9px,3dvh,15px)] font-black shadow-lg ${
                    p.outcome === 'correct' ? 'bg-emerald-500 text-white' : 'bg-rose-600 text-white'
                  }`}
                >
                  {p.outcome === 'correct' ? `✓ ${p.rank}.` : '✕'}
                </span>
              )}
            </div>

            <div className="relative z-10 min-w-0 flex-1 pb-[0.6dvh]">
              <p className="truncate text-[length:clamp(10px,3.2dvh,15px)] leading-tight font-bold text-white/80">
                {p.name}
                {isTurn && <span className="ml-1 rounded-full bg-amber-300 px-1.5 text-[0.75em] text-amber-950">SORUYOR</span>}
                {!isTurn && offline && <span className="ml-1 text-[0.8em] font-normal text-white/60">çevrimdışı</span>}
              </p>
              <p className="truncate text-[length:clamp(12px,4.6dvh,22px)] leading-tight font-extrabold text-amber-100 uppercase drop-shadow">
                {card ? card.name : 'Sonraki turda'}
              </p>
              <MiniRack seed={p.seed} total={total} knocked={knocked} />
              {done ? (
                <p
                  className={`mt-[0.3dvh] truncate text-[length:clamp(8px,2.4dvh,12px)] font-bold ${
                    p.outcome === 'correct' ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {p.outcome === 'correct' ? `Bildi! ${p.rank}. sıra +${p.roundPoints}` : 'Yanlış tahmin, 0 puan'} · sırası gelmeyecek
                </p>
              ) : (
                <p className="mt-[0.3dvh] text-[length:clamp(8px,2.4dvh,12px)] text-white/60">
                  Ayakta {total - knocked}/{total} · ⭐ {p.score}
                </p>
              )}
            </div>

            {isTurn && offline && canSkip && (
              <button
                type="button"
                disabled={busy}
                onClick={onSkip}
                className="absolute top-0 right-0 z-20 rounded-full bg-rose-500 px-3 py-[0.5dvh] text-[length:clamp(9px,2.6dvh,13px)] font-bold shadow-lg active:scale-95 disabled:opacity-50"
              >
                Sırayı atla ⏭
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
