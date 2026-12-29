import type { ReactNode } from 'react'
import type { Card } from '../data/deck'
import { useArmedTap } from '../lib/hooks'
import type { Player, RoomStatus } from '../lib/types'
import { Avatar } from './Avatar'
import { CardBack, CardFace } from './CardFace'

interface ActionBarProps {
  me: Player
  myCard: Card | null
  status: RoomStatus
  isMyTurn: boolean
  currentName: string | null
  remaining: number
  total: number
  busy: boolean
  onGuess: () => void
  onEndTurn: () => void
  /** Son şansta soru hakkı bitti: sırayı bitiremez, tahmin etmek zorunda. */
  mustGuess?: boolean
  /** Son şansta kalan soru hakkı (benim sıramdayken); normalde null. */
  questionsLeft?: number | null
  onResetBoard: () => void
  onShowResults: () => void
  onLeave: () => void
}

function Btn({
  children,
  onClick,
  disabled,
  tone = 'default',
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  tone?: 'primary' | 'default' | 'warn'
}) {
  const tones = {
    // Masadaki jetonlar gibi: alt gölgeli, basınca çöken butonlar.
    primary: 'bg-amber-300 text-amber-950 shadow-[0_0.6dvh_0_#b45309] active:shadow-none',
    default: 'bg-amber-50 text-amber-950 shadow-[0_0.6dvh_0_#a8a29e] active:shadow-none',
    warn: 'bg-rose-500 text-white shadow-[0_0.6dvh_0_#9f1239] active:shadow-none',
  }
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`h-[clamp(30px,10.5dvh,46px)] w-full rounded-2xl px-1 text-[length:clamp(11px,3.4dvh,16px)] leading-tight font-extrabold transition active:translate-y-[0.6dvh] disabled:translate-y-0 disabled:opacity-35 disabled:shadow-none ${tones[tone]}`}
    >
      {children}
    </button>
  )
}

export function ActionBar(props: ActionBarProps) {
  const { me, myCard, status, isMyTurn, currentName, remaining, total, busy } = props
  const reset = useArmedTap()
  const leave = useArmedTap()
  const playing = status === 'playing'
  const done = me.outcome !== null

  return (
    <aside className="flex h-full w-[clamp(112px,17vw,180px)] shrink-0 flex-col gap-[1.4dvh] border-l-4 border-amber-900/80 bg-[linear-gradient(180deg,#5b3a1e,#3a2312)] p-[1.4dvh] shadow-[-1dvh_0_2dvh_rgb(0_0_0/0.35)]">
      <div
        className={`flex flex-col items-center gap-[0.8dvh] rounded-2xl border-2 p-[1dvh] ${
          isMyTurn ? 'border-amber-300 bg-amber-300/15 motion-safe:animate-turn-glow' : 'border-amber-950/60 bg-black/20'
        }`}
      >
        <div className="flex w-full min-w-0 items-center gap-[1dvh]">
          <Avatar player={me} className="w-[min(7dvh,5vw)] text-[length:min(4.2dvh,3vw)]" />
          <span className="truncate text-[length:clamp(10px,3.2dvh,15px)] font-bold">{me.name}</span>
        </div>
        <div className="h-[17dvh] w-full">
          {(!playing || done) && myCard ? (
            <CardFace
              card={myCard}
              emojiClass="text-[length:min(8dvh,5vw)]"
              nameClass="text-[length:clamp(9px,2.8dvh,14px)]"
            />
          ) : (
            <CardBack label="Senin kartın" />
          )}
        </div>
      </div>

      <div className="text-center leading-tight">
        <p className="text-[length:clamp(10px,3.2dvh,15px)] text-amber-100/80">
          Ayakta: <b className="text-white">{remaining}</b>/{total}
        </p>
        {playing && done && (
          <p
            className={`text-[length:clamp(10px,3dvh,14px)] leading-tight font-extrabold ${me.outcome === 'correct' ? 'text-emerald-300' : 'text-rose-300'}`}
          >
            {me.outcome === 'correct' ? `✅ Bildin! ${me.rank}. sıra +${me.roundPoints}` : '❌ Yanlış tahmin, 0 puan'}
            <span className="block text-[0.85em] font-bold text-amber-100/60">Tur bitene kadar sıra sana gelmez</span>
          </p>
        )}
        {playing && !done && (
          <p
            className={`truncate text-[length:clamp(10px,3dvh,14px)] font-bold ${isMyTurn ? 'text-amber-300' : 'text-amber-100/60'}`}
          >
            {isMyTurn ? 'Sıra sende!' : currentName ? `Sıra: ${currentName}` : ''}
          </p>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-[1.2dvh]">
        {playing && !done && (
          <>
            <Btn tone="primary" disabled={!isMyTurn || busy} onClick={props.onGuess}>
              🎯 Tahmin Et
            </Btn>
            <Btn disabled={!isMyTurn || busy || props.mustGuess} onClick={props.onEndTurn}>
              {props.mustGuess
                ? 'Hak bitti, tahmin et!'
                : props.questionsLeft != null
                  ? `Sırayı Bitir (${props.questionsLeft} hak)`
                  : 'Sırayı Bitir ➡️'}
            </Btn>
          </>
        )}
        <Btn tone={playing ? 'default' : 'primary'} onClick={props.onShowResults}>
          🏆 {playing ? `Puanlar · ${me.score}` : 'Son puanlar'}
        </Btn>
        <Btn tone={reset.armed ? 'warn' : 'default'} onClick={() => reset.tap(props.onResetBoard)}>
          {reset.armed ? 'Emin misin?' : '↺ Sıfırla'}
        </Btn>
        <button
          type="button"
          onClick={() => leave.tap(props.onLeave)}
          className={`text-[length:clamp(9px,2.6dvh,12px)] underline underline-offset-2 ${leave.armed ? 'font-bold text-rose-300' : 'text-amber-100/50'}`}
        >
          {leave.armed ? 'Çıkmak için tekrar dokun' : 'Odadan çık'}
        </button>
      </div>
    </aside>
  )
}
