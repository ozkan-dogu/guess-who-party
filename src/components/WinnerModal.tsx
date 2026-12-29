import { getCard } from '../data/deck'
import type { Player, Room } from '../lib/types'
import { CardFace } from './CardFace'
import { Scoreboard } from './Scoreboard'

interface WinnerModalProps {
  uid: string
  room: Room
  canControl: boolean
  busy: boolean
  /** true: tur bitti ("Son puanlar"); false: tur ortasında puan tablosu. */
  finished: boolean
  onNewRound: () => void
  onBackToLobby: () => void
  onLeave: () => void
  onClose: () => void
}

interface Row {
  id: string
  p: Player
  place: number
}

/** Bu turun sıralaması: önce doğru bilenler bilme sırasıyla, sonra bilemeyenler ortak son sırada. */
function roundRows(room: Room): Row[] {
  const entries = Object.entries(room.players)
  const correct = entries.filter(([, p]) => p.outcome === 'correct').sort(([, a], [, b]) => a.rank - b.rank)
  const rest = entries
    .filter(([, p]) => p.outcome !== 'correct')
    .sort(([, a], [, b]) => b.score - a.score || a.joinedAt - b.joinedAt)
  return [
    ...correct.map(([id, p]) => ({ id, p, place: p.rank })),
    ...rest.map(([id, p]) => ({ id, p, place: correct.length + 1 })),
  ]
}

const btnBase =
  'flex items-center justify-center gap-2 rounded-2xl px-4 py-[1.6dvh] text-[length:clamp(12px,3.8dvh,18px)] font-extrabold active:translate-y-[0.6dvh] active:shadow-none disabled:opacity-40'
const cream = `${btnBase} bg-[#f5e6c8] text-[#4a2c14] shadow-[0_0.6dvh_0_#b49a74]`
const gold = `${btnBase} bg-amber-400 text-[#3b2110] shadow-[0_0.6dvh_0_#b45309]`

export function WinnerModal(props: WinnerModalProps) {
  const { uid, room, canControl, busy, finished } = props

  return (
    <div className="safe-area fixed inset-0 z-40 grid place-items-center bg-black/70 p-[2dvh] backdrop-blur-sm">
      <div className="flex max-h-full w-full max-w-[min(860px,96vw)] flex-col gap-[1.4dvh] overflow-y-auto rounded-[3dvh] border-4 border-[#3b2414] bg-[#5b3a22] p-[3dvh] shadow-2xl motion-safe:animate-pop">
        {finished ? <FinalScores room={room} uid={uid} /> : <MidRound room={room} uid={uid} />}

        <div className="mt-[1dvh] grid grid-cols-3 gap-[1.6dvh]">
          {finished ? (
            <>
              <button type="button" disabled={busy} onClick={props.onNewRound} className={cream}>
                🔄 {busy ? 'Dağıtılıyor…' : 'Tekrar oyna'}
              </button>
              <button
                type="button"
                disabled={busy || !canControl}
                onClick={props.onBackToLobby}
                className={cream}
                title={canControl ? undefined : 'Sadece host lobiye döndürebilir'}
              >
                ‹ Lobiye dön
              </button>
              <button type="button" onClick={props.onLeave} className={gold}>
                🚪 Menüye dön
              </button>
            </>
          ) : (
            <button type="button" onClick={props.onClose} className={`${gold} col-start-2`}>
              Kapat
            </button>
          )}
        </div>
        {finished && (
          <button type="button" onClick={props.onClose} className="text-center text-[length:clamp(10px,2.8dvh,13px)] text-amber-100/70 underline">
            Board'a bak
          </button>
        )}
      </div>
    </div>
  )
}

function FinalScores({ room, uid }: { room: Room; uid: string }) {
  const rows = roundRows(room)
  const first = rows.find((r) => r.p.outcome === 'correct')
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-[length:clamp(22px,8dvh,42px)] leading-none font-black text-[#fdf3dc] drop-shadow-[0_0.4dvh_0_#2b1709]">
            Son puanlar
          </h2>
          <p className="mt-[0.6dvh] text-[length:clamp(13px,4.4dvh,22px)] font-extrabold text-amber-300">
            {first ? (first.id === uid ? 'Sen kazandın! 🎉' : `${first.p.name} kazandı!`) : 'Kimse bilemedi! 😅'}
          </p>
        </div>
        <div className="flex shrink-0 gap-[2vw] pr-[1vw] text-[length:clamp(10px,3dvh,15px)] font-bold text-[#f5e6c8]">
          <span className="w-[10vw] text-center">Bu tur</span>
          <span className="w-[12vw] text-center">Masa toplamı</span>
        </div>
      </div>

      <ol className="flex flex-col gap-[1.2dvh]">
        {rows.map(({ id, p, place }) => {
          const card = getCard(p.assignedCardId)
          const isFirst = first?.id === id
          return (
            <li
              key={id}
              className={`flex items-center gap-[2vw] rounded-[2dvh] px-[2vw] py-[1dvh] shadow-[0_0.5dvh_0_rgb(0_0_0/0.25)] ${
                isFirst ? 'bg-amber-400 text-[#3b2110]' : 'bg-[#f5e6c8] text-[#4a2c14]'
              } ${id === uid ? 'ring-4 ring-white/60' : ''}`}
            >
              <span className="w-[4vw] text-center text-[length:clamp(18px,6dvh,32px)] font-black">{place}</span>
              <div className="aspect-[5/6] h-[11dvh] shrink-0">
                {card && <CardFace card={card} compact emojiClass="text-[length:min(6.5dvh,4vw)]" />}
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[length:clamp(14px,4.8dvh,24px)] font-black">
                  {p.name}
                  {isFirst && ' 👑'}
                  {id === uid && <span className="text-[0.6em] font-bold opacity-70"> (sen)</span>}
                  {p.outcome === 'wrong' && (
                    <span className="ml-2 rounded-full bg-rose-600 px-2 align-middle text-[0.5em] font-bold text-white">❌ yanlış tahmin</span>
                  )}
                  {p.outcome === null && (
                    <span className="ml-2 rounded-full bg-black/20 px-2 align-middle text-[0.5em] font-bold">tahmin etmedi</span>
                  )}
                </p>
                <p className="truncate text-[length:clamp(11px,3.4dvh,17px)] font-bold opacity-75">
                  {card?.name ?? '—'}
                </p>
              </div>
              <p className="w-[10vw] shrink-0 text-center">
                <span className="text-[length:clamp(18px,6dvh,32px)] font-black">{p.roundPoints}</span>
                <span className="ml-1 text-[length:clamp(9px,2.6dvh,13px)] font-bold opacity-70">puan</span>
              </p>
              <p className="w-[12vw] shrink-0 rounded-[1.5dvh] bg-[#fdf3dc] py-[0.6dvh] text-center text-[length:clamp(18px,6dvh,32px)] font-black text-[#3b2110] shadow-inner">
                {p.score}
              </p>
            </li>
          )
        })}
      </ol>
      <p className="text-center text-[length:clamp(9px,2.6dvh,12px)] text-amber-100/60">
        Puanlama: ilk bilen {room.turnOrder.length} puan, sonrakiler birer eksik · yanlış tahmin 0 puan
      </p>
    </>
  )
}

function MidRound({ room, uid }: { room: Room; uid: string }) {
  return (
    <>
      <div className="text-center">
        <h2 className="text-[length:clamp(18px,6.5dvh,34px)] leading-tight font-black">🏆 Puan Tablosu</h2>
        <p className="text-[length:clamp(10px,3dvh,14px)] text-amber-100/70">
          {room.round}. tur sürüyor · tahmin eden oyuncular bu tur bir daha sıra almaz
        </p>
      </div>
      <Scoreboard room={room} uid={uid} />
    </>
  )
}
