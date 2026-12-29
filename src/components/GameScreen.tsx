import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FALLBACK_BOARD, getCard } from '../data/deck'
import { useRemaining } from '../lib/clock'
import { isOnline, useBoard, useWakeLock } from '../lib/hooks'
import { seededShuffle } from '../lib/random'
import { backToLobby, GameError, nextTurn, reportKnocked, resetRound, setGuessing, submitGuess } from '../lib/roomService'
import { setSoundSettings, sfx, useSoundSettings } from '../lib/sound'
import { BOARD_PREFIX } from '../lib/storage'
import type { OnlineMap, Room } from '../lib/types'
import { ActionBar } from './ActionBar'
import { GameBoard } from './GameBoard'
import { GuessEffects } from './GuessEffects'
import { GuessModal } from './GuessModal'
import { TopBar } from './TopBar'
import { WinnerModal } from './WinnerModal'

interface Toast {
  id: number
  text: string
  tone: 'info' | 'error' | 'turn' | 'good'
}

interface GameScreenProps {
  uid: string
  code: string
  room: Room
  online: OnlineMap
  onLeave: () => void
}

/** Sıra süresi dolduğunda: önce sırası gelen oyuncunun cihazı geçirir; o çevrimdışıysa diğerleri biraz sonra. */
const TIMEOUT_GRACE_OTHERS_MS = 2500

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** App tarafından `key={code:round}` ile render edilir: her yeni turda board ve modallar sıfırlanır. */
export function GameScreen({ uid, code, room, online, onLeave }: GameScreenProps) {
  const { players, turnOrder } = room
  const me = players[uid]
  const playing = room.status === 'playing'
  const currentId = playing ? (turnOrder[room.currentTurnIndex] ?? null) : null
  const isMyTurn = currentId === uid
  const iAmDone = me?.outcome != null
  const canControl = room.hostId === uid || !isOnline(online, room.hostId)

  const cardIds = room.board.length ? room.board : FALLBACK_BOARD
  // Her oyuncunun ıstakası kendine özel karışık: kimse diğerinin dizilişini bilemez. Yenilemede aynı kalır.
  const cardKey = cardIds.join(',')
  // Tohum koltuğa bağlı: koltuk başka cihaza devredilse de ıstaka aynı dizilir.
  const seatSeed = me?.seed ?? uid
  const myCards = useMemo(
    () => seededShuffle(cardKey.split(','), `${seatSeed}:${room.round}`),
    [cardKey, seatSeed, room.round],
  )

  const board = useBoard(`${BOARD_PREFIX}${code}:${uid}:${room.round}`, me?.knockedIds)
  const [guessOpen, setGuessOpen] = useState(false)
  const [resultsDismissed, setResultsDismissed] = useState(false)
  const [scoresOpen, setScoresOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastSeq = useRef(0)

  useWakeLock(true)

  const showToast = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = ++toastSeq.current
    setToasts((t) => [...t.slice(-1), { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])

  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      setBusy(true)
      try {
        await action()
      } catch (e) {
        if (!(e instanceof GameError)) console.error(e)
        showToast(e instanceof GameError ? e.message : 'Bağlantı hatası, tekrar dene.', 'error')
      } finally {
        setBusy(false)
      }
    },
    [showToast],
  )

  // Sıra bana geçince haber ver (titreşim sadece Android'de çalışır).
  const prevTurn = useRef(currentId)
  useEffect(() => {
    if (prevTurn.current === currentId) return
    prevTurn.current = currentId
    if (currentId === uid) {
      showToast('Sıra sende! 🎯', 'turn')
      navigator.vibrate?.(120)
      sfx.myTurn()
    }
  }, [currentId, uid, showToast])

  // Süre dolumlarını duyur.
  const seenTimeout = useRef(room.lastTimeout?.ts ?? null)
  useEffect(() => {
    const t = room.lastTimeout
    if (!t || t.ts === seenTimeout.current) return
    seenTimeout.current = t.ts
    showToast(t.playerId === uid ? '⏰ Süren doldu, sıra geçti' : `⏰ ${players[t.playerId]?.name ?? 'Biri'}: süre doldu`, 'info')
  }, [room.lastTimeout, uid, players, showToast])

  // Sıra süresi
  const turnSeconds = room.settings.turnSeconds
  const deadline = playing && turnSeconds > 0 && room.turnStartedAt > 0 ? room.turnStartedAt + turnSeconds * 1000 : null
  const remainingMs = useRemaining(deadline)

  // Son 10 saniye: her saniye tik (son 3 saniye daha tiz)
  const secondsLeft = remainingMs === null ? null : Math.ceil(remainingMs / 1000)
  useEffect(() => {
    if (secondsLeft === null || secondsLeft > 10 || secondsLeft <= 0) return
    sfx.tick(secondsLeft <= 3)
  }, [secondsLeft])
  const timeoutFired = useRef<string | null>(null)
  useEffect(() => {
    if (deadline === null || remainingMs === null) return
    const limit = isMyTurn ? 0 : -TIMEOUT_GRACE_OTHERS_MS
    if (remainingMs > limit) return
    const key = `${room.round}:${room.currentTurnIndex}:${room.turnStartedAt}`
    if (timeoutFired.current === key) return
    timeoutFired.current = key
    setGuessOpen(false)
    nextTurn(code, { round: room.round, index: room.currentTurnIndex, startedAt: room.turnStartedAt }, 'timeout').catch(
      () => {
        timeoutFired.current = null // bağlantı hatası: bir sonraki tikte tekrar dene
      },
    )
  }, [deadline, remainingMs, isMyTurn, code, room.round, room.currentTurnIndex, room.turnStartedAt])

  // Diğer oyuncular, oturma sırası hissi için benden sonra gelenden başlayarak.
  const myIdx = turnOrder.indexOf(uid)
  const rotated = myIdx >= 0 ? [...turnOrder.slice(myIdx + 1), ...turnOrder.slice(0, myIdx)] : turnOrder
  const late = Object.keys(players).filter((id) => !turnOrder.includes(id)) // tur bittikten sonra katılanlar
  const others = [...rotated, ...late].filter((id) => id !== uid && players[id])

  // Devrilen kart sayısını diğerlerine bildir (kısa gecikmeyle: hızlı dokunuşlarda tek yazma).
  const knockedList = cardIds.filter((id) => board.closed.has(id))
  const knockedCount = knockedList.length
  const knockedKey = knockedList.join(',')
  const reportedKey = me?.knockedIds.join(',')
  useEffect(() => {
    if (reportedKey === undefined || reportedKey === knockedKey) return
    const t = setTimeout(() => {
      reportKnocked(code, uid, knockedKey ? knockedKey.split(',') : []).catch(() => {})
    }, 350)
    return () => clearTimeout(t)
  }, [code, uid, knockedKey, reportedKey])

  if (!me) return null

  const myCard = getCard(me.assignedCardId)
  const canSkip = currentId !== null && currentId !== uid && !isOnline(online, currentId)
  const expected = { round: room.round, index: room.currentTurnIndex, startedAt: room.turnStartedAt }
  const endTurn = () => run(() => nextTurn(code, expected))

  // Tahmin ekranını açınca herkese "X tahmin ediyor…" gider; vazgeçince kalkar.
  const openGuess = () => {
    setGuessOpen(true)
    setGuessing(code, uid, true).catch(() => {})
  }
  const cancelGuess = () => {
    setGuessOpen(false)
    setGuessing(code, uid, false).catch(() => {})
  }

  const guess = (cardId: string) =>
    run(async () => {
      const correct = await submitGuess(code, uid, cardId)
      setGuessOpen(false)
      // Yanlış tahmin edilen kartın ben olmadığım kesin: board'da otomatik devir.
      if (!correct) board.close(cardId)
    })

  const currentName = currentId ? (players[currentId]?.name ?? null) : null
  const lowTime = remainingMs !== null && remainingMs <= 10_000
  // Son şans: tek kişi kaldı, sınırlı soru hakkı var.
  const lastChance = playing && room.lastChanceLeft !== null ? room.lastChanceLeft : null
  const mustGuess = isMyTurn && lastChance === 0
  const bannerText = isMyTurn
    ? lastChance === null
      ? '🎯 Sıra sende: soru sor, kartları devir!'
      : lastChance === 0
        ? '⚠️ Soru hakkın bitti: şimdi tahmin et!'
        : `⏳ Son şans! Kalan soru hakkın: ${lastChance}`
    : lastChance === null
      ? `🎯 ${currentName ?? '…'} soruyor`
      : lastChance === 0
        ? `⚠️ ${currentName ?? '…'} soru hakkını bitirdi, tahmin etmeli`
        : `⏳ ${currentName ?? '…'} son şansında: ${lastChance} soru hakkı`

  return (
    <div id="game-root" className="safe-area relative flex h-dvh w-screen overflow-hidden">
      <Garland />
      <SoundToggles />

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Sıra kimde + kalan süre: üstte ortada */}
        <div className="relative z-20 flex h-[7dvh] shrink-0 items-end justify-center gap-[1vw]">
          {playing && (
            <p
              className={`rounded-full px-[3dvh] py-[0.4dvh] text-[length:clamp(11px,3.8dvh,18px)] leading-tight font-extrabold shadow-lg ${
                isMyTurn ? 'bg-amber-300 text-amber-950 motion-safe:animate-turn-glow' : 'bg-black/45 text-amber-50'
              }`}
            >
              {bannerText}
            </p>
          )}
          {playing && remainingMs !== null && (
            <p
              className={`rounded-full px-[2dvh] py-[0.4dvh] font-mono text-[length:clamp(11px,3.8dvh,18px)] leading-tight font-black tabular-nums shadow-lg ${
                lowTime ? 'bg-rose-600 text-white motion-safe:animate-pulse' : 'bg-black/45 text-amber-50'
              }`}
            >
              ⏱ {formatClock(remainingMs)}
            </p>
          )}
        </div>

        <TopBar
          className="h-[31%] shrink-0 pt-[0.5dvh]"
          ids={others}
          players={players}
          currentId={currentId}
          online={online}
          total={cardIds.length}
          canSkip={canSkip}
          busy={busy}
          onSkip={endTurn}
        />
        <GameBoard
          className="min-h-0 flex-1 px-[1dvh] pt-[1dvh] pb-[1.4dvh]"
          cardIds={myCards}
          closed={board.closed}
          onToggle={(id) => {
            sfx.knock()
            board.toggle(id)
          }}
          glow={isMyTurn}
        />
      </div>

      <ActionBar
        me={me}
        myCard={myCard}
        status={room.status}
        isMyTurn={isMyTurn}
        currentName={currentName}
        remaining={cardIds.length - knockedCount}
        total={cardIds.length}
        busy={busy}
        onGuess={openGuess}
        onEndTurn={endTurn}
        mustGuess={mustGuess}
        questionsLeft={isMyTurn ? lastChance : null}
        onResetBoard={board.reset}
        onShowResults={() => (playing ? setScoresOpen(true) : setResultsDismissed(false))}
        onLeave={onLeave}
      />

      {playing && isMyTurn && !iAmDone && guessOpen && (
        <GuessModal cardIds={myCards} closed={board.closed} busy={busy} onCancel={cancelGuess} onConfirm={guess} />
      )}

      {playing && scoresOpen && (
        <WinnerModal
          uid={uid}
          room={room}
          canControl={canControl}
          busy={busy}
          finished={false}
          onNewRound={() => {}}
          onBackToLobby={() => {}}
          onLeave={onLeave}
          onClose={() => setScoresOpen(false)}
        />
      )}

      {room.status === 'finished' && !resultsDismissed && (
        <WinnerModal
          uid={uid}
          room={room}
          canControl={canControl}
          busy={busy}
          finished
          onNewRound={() => run(() => resetRound(code))}
          onBackToLobby={() => run(() => backToLobby(code))}
          onLeave={onLeave}
          onClose={() => setResultsDismissed(true)}
        />
      )}

      <GuessEffects room={room} uid={uid} />

      <div className="pointer-events-none fixed inset-x-0 top-[8dvh] z-50 flex flex-col items-center gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`max-w-[80vw] rounded-full px-5 py-2 text-center text-[length:clamp(12px,3.6dvh,17px)] font-bold shadow-xl motion-safe:animate-pop ${
              t.tone === 'turn'
                ? 'bg-amber-300 text-slate-900'
                : t.tone === 'error'
                  ? 'bg-rose-600'
                  : t.tone === 'good'
                    ? 'bg-emerald-600'
                    : 'bg-slate-800'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  )
}

const BULB_COLORS = ['#f87171', '#fbbf24', '#4ade80', '#60a5fa']

/** Üst kenarda yanıp sönen yılbaşı ışıkları (dekor). */
function Garland() {
  const count = 22
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[6dvh]" aria-hidden>
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 10">
        <path
          d="M0 2 Q 6.25 7 12.5 2 T 25 2 T 37.5 2 T 50 2 T 62.5 2 T 75 2 T 87.5 2 T 100 2"
          fill="none"
          stroke="#1f2937"
          strokeWidth="0.6"
        />
      </svg>
      {Array.from({ length: count }, (_, i) => {
        const x = ((i + 0.5) / count) * 100
        // Telin dalgasına yakın: her 12.5%'te bir çukur.
        const y = 20 + 50 * Math.abs(Math.sin((x / 12.5) * Math.PI))
        return (
          <span
            key={i}
            className="bulb absolute size-[1.3dvh] -translate-x-1/2 rounded-full motion-safe:animate-twinkle"
            style={{ left: `${x}%`, top: `${y}%`, color: BULB_COLORS[i % BULB_COLORS.length], animationDelay: `${(i % 5) * 0.45}s` }}
          />
        )
      })}
    </div>
  )
}

/** Sağ üstte: efekt ve müzik aç/kapa (bu cihaza özel, hatırlanır). */
function SoundToggles() {
  const { sfx: sfxOn, music: musicOn } = useSoundSettings()
  const btn =
    'grid size-[min(7dvh,40px)] place-items-center rounded-full bg-black/45 text-[length:min(3.6dvh,20px)] shadow-lg active:scale-90'
  return (
    <div className="absolute top-[0.8dvh] right-[calc(clamp(112px,17vw,180px)+1dvh)] z-30 flex gap-[1dvh]">
      <button
        type="button"
        aria-pressed={sfxOn}
        aria-label={sfxOn ? 'Ses efektlerini kapat' : 'Ses efektlerini aç'}
        onClick={() => setSoundSettings({ sfx: !sfxOn })}
        className={`${btn} ${sfxOn ? '' : 'opacity-50'}`}
      >
        {sfxOn ? '🔊' : '🔇'}
      </button>
      <button
        type="button"
        aria-pressed={musicOn}
        aria-label={musicOn ? 'Müziği kapat' : 'Müziği aç'}
        onClick={() => setSoundSettings({ music: !musicOn })}
        className={`${btn} relative ${musicOn ? '' : 'opacity-50'}`}
      >
        🎵
        {!musicOn && <span className="absolute h-[2px] w-[70%] rotate-45 rounded bg-rose-400" />}
      </button>
    </div>
  )
}
