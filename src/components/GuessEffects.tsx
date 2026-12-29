import confetti from 'canvas-confetti'
import { useEffect, useRef, useState } from 'react'
import { getCard } from '../data/deck'
import { sfx } from '../lib/sound'
import type { Room } from '../lib/types'

interface Result {
  key: number
  correct: boolean
  isMe: boolean
  name: string
  title: string
  subtitle: string
}

const PARTY_COLORS = ['#fbbf24', '#f87171', '#4ade80', '#60a5fa', '#f472b6', '#ffffff']

function celebrate(big: boolean) {
  const base = { colors: PARTY_COLORS, disableForReducedMotion: true, zIndex: 70 }
  confetti({ ...base, particleCount: big ? 160 : 90, spread: big ? 100 : 70, startVelocity: big ? 55 : 40, origin: { y: 0.6 } })
  if (!big) return
  // Kendi doğru tahminim: iki yandan da patlasın
  setTimeout(() => confetti({ ...base, particleCount: 80, angle: 60, spread: 60, origin: { x: 0, y: 0.75 } }), 250)
  setTimeout(() => confetti({ ...base, particleCount: 80, angle: 120, spread: 60, origin: { x: 1, y: 0.75 } }), 400)
  setTimeout(() => confetti({ ...base, particleCount: 120, spread: 160, startVelocity: 30, origin: { y: 0.3 } }), 800)
}

/** Yanlış tahmin: oyun alanını sars. */
function shake() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  document.getElementById('game-root')?.animate(
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-10px) rotate(-0.4deg)' },
      { transform: 'translateX(9px) rotate(0.4deg)' },
      { transform: 'translateX(-7px)' },
      { transform: 'translateX(5px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 520, easing: 'ease-out' },
  )
}

const SAD = ['💔', '😵', '🌧️', '🙈', '💔', '😿']

/**
 * Tahmin anları: "X tahmin ediyor…" duyurusu, doğru tahminde konfeti + melodi,
 * yanlış tahminde sarsıntı + kırmızı parlama + 💔 yağmuru + hüzünlü trombon. Herkesin ekranında görünür;
 * tahmin eden kişinin kendi ekranında daha büyük kutlama ve kişisel mesaj çıkar.
 */
export function GuessEffects({ room, uid }: { room: Room; uid: string }) {
  const [result, setResult] = useState<Result | null>(null)
  const seen = useRef(room.lastGuess?.ts ?? null)
  const seenStatus = useRef(room.status)

  // Tahmin sonucu
  useEffect(() => {
    const g = room.lastGuess
    if (!g || g.ts === seen.current) return
    seen.current = g.ts
    const p = room.players[g.playerId]
    const name = p?.name ?? 'Biri'
    const isMe = g.playerId === uid
    const card = getCard(g.correct ? g.cardId : p?.assignedCardId)
    const guessed = getCard(g.cardId)
    let title: string
    let subtitle: string
    if (g.correct) {
      title = isMe ? '🎉 Bildin!' : `🎉 ${name} doğru tahmin etti!`
      subtitle = `${card ? `${card.emoji} ${card.name}` : ''} · ${p?.rank ?? ''}. sıra · +${p?.roundPoints ?? 0} puan`
      celebrate(isMe)
      sfx.correct()
    } else if (g.reason === 'outOfChances') {
      title = isMe ? '⌛ Hakkın bitti' : `⌛ ${name} hakkını bitirdi`
      subtitle = `Tahmin etmedi · Doğrusu: ${card?.name ?? '?'}`
      shake()
      sfx.wrong()
    } else {
      title = isMe ? '💔 Bilemedin' : `😵 ${name} bilemedi`
      subtitle = `${isMe ? 'Seçtiğin' : 'Seçtiği'}: ${guessed?.name ?? '?'} · Doğrusu: ${card?.name ?? '?'}`
      shake()
      sfx.wrong()
    }
    // Dış sistemden (Firebase) gelen olaya tepki: kısa süreli duyuru.
    // oxlint-disable-next-line react/set-state-in-effect
    setResult({ key: g.ts, correct: g.correct, isMe, name, title, subtitle })
    const t = setTimeout(() => setResult((r) => (r?.key === g.ts ? null : r)), 3600)
    return () => clearTimeout(t)
  }, [room.lastGuess, room.players, uid])

  // Tur bitti: fanfar (sonuç sesinden sonra)
  useEffect(() => {
    if (seenStatus.current === room.status) return
    seenStatus.current = room.status
    if (room.status !== 'finished') return
    const t = setTimeout(() => sfx.fanfare(), 1600)
    return () => clearTimeout(t)
  }, [room.status])

  // Biri tahmin ekranını açtı: herkese duyur (tahmin eden hariç)
  const guesser = room.status === 'playing' && room.guessing && room.guessing.playerId !== uid ? room.players[room.guessing.playerId] : null
  const guessingKey = guesser ? room.guessing?.ts : null
  useEffect(() => {
    if (guessingKey) sfx.drumroll()
  }, [guessingKey])

  return (
    <>
      {guesser && !result && (
        <div className="pointer-events-none fixed inset-x-0 top-[16dvh] z-[55] flex justify-center">
          <div className="rounded-3xl border-2 border-amber-300 bg-slate-950/85 px-[4dvh] py-[2dvh] text-center shadow-2xl motion-safe:animate-pulse">
            <p className="text-[length:clamp(18px,7dvh,36px)] leading-tight font-black text-amber-200">
              🤔 {guesser.name} tahmin ediyor…
            </p>
            <p className="text-[length:clamp(10px,3dvh,15px)] text-amber-50/80">Nefesler tutuldu!</p>
          </div>
        </div>
      )}

      {result && (
        <div key={result.key} className="pointer-events-none fixed inset-0 z-[65]">
          {!result.correct && (
            <>
              <div className="absolute inset-0 bg-[radial-gradient(circle,transparent_35%,rgb(220_38_38/0.55))] motion-safe:animate-flash" />
              {Array.from({ length: 18 }, (_, i) => (
                <span
                  key={i}
                  className="absolute top-0 text-[length:min(7dvh,5vw)] motion-safe:animate-fall"
                  style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.18}s` }}
                >
                  {SAD[i % SAD.length]}
                </span>
              ))}
            </>
          )}
          <div className="absolute inset-0 grid place-items-center p-[3dvh]">
            <div
              className={`rounded-3xl border-4 px-[5dvh] py-[3dvh] text-center shadow-2xl motion-safe:animate-announce ${
                result.correct ? 'border-amber-300 bg-emerald-700/95' : 'border-rose-300 bg-rose-900/95'
              }`}
            >
              <p className="text-[length:clamp(22px,9dvh,48px)] leading-tight font-black text-white drop-shadow">
                {result.title}
              </p>
              <p className="mt-[1dvh] text-[length:clamp(12px,4dvh,20px)] font-bold text-white/90">{result.subtitle}</p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
