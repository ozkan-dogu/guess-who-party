import { getCard } from '../data/deck'
import { rankedPlayerIds, type Player, type Room } from '../lib/types'
import { Avatar } from './Avatar'

const MEDALS = ['🥇', '🥈', '🥉']

function outcomeLabel(p: Player): string {
  if (p.outcome === 'correct') return `${MEDALS[p.rank - 1] ?? '✅'} ${p.rank}. bildi`
  if (p.outcome === 'wrong') return '❌ Yanlış'
  return '…'
}

interface ScoreboardProps {
  room: Room
  uid: string
  /** Tur bittiyse herkesin kartını da göster. */
  revealCards?: boolean
}

/** Puan tablosu: toplam puana göre sıralı; bu turun sonucu ve kazanılan puan. */
export function Scoreboard({ room, uid, revealCards = false }: ScoreboardProps) {
  const ids = rankedPlayerIds(room)
  return (
    <table className="w-full border-separate border-spacing-y-[0.8dvh] text-left">
      <thead>
        <tr className="text-[length:clamp(9px,2.6dvh,12px)] text-amber-100/60 uppercase">
          <th className="w-[3em] text-center font-bold">#</th>
          <th className="font-bold">Oyuncu</th>
          {revealCards && <th className="font-bold">Kartı</th>}
          <th className="font-bold">Bu tur</th>
          <th className="text-right font-bold">Puan</th>
        </tr>
      </thead>
      <tbody>
        {ids.map((id, i) => {
          const p = room.players[id]
          const card = getCard(p.assignedCardId)
          return (
            <tr key={id} className={`bg-black/25 text-[length:clamp(11px,3.4dvh,16px)] ${id === uid ? 'outline-2 outline-amber-300/70' : ''}`}>
              <td className="rounded-l-xl py-[0.8dvh] text-center font-black text-amber-200">{i + 1}</td>
              <td>
                <div className="flex min-w-0 items-center gap-2">
                  <Avatar player={p} className="w-[min(6dvh,4vw)] text-[length:min(3.6dvh,2.6vw)]" />
                  <span className="truncate font-bold">
                    {p.name}
                    {id === uid && <span className="font-normal text-white/60"> (sen)</span>}
                  </span>
                </div>
              </td>
              {revealCards && (
                <td className="whitespace-nowrap">
                  {card ? (
                    <span>
                      {card.emoji} <span className="font-bold uppercase">{card.name}</span>
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
              )}
              <td className="whitespace-nowrap">
                <span className={p.outcome === 'wrong' ? 'text-rose-300' : p.outcome === 'correct' ? 'text-emerald-300' : 'text-white/50'}>
                  {outcomeLabel(p)}
                </span>
                {p.outcome === 'correct' && <span className="ml-1 font-bold text-amber-200">+{p.roundPoints}</span>}
              </td>
              <td className="rounded-r-xl pr-3 text-right text-[1.2em] font-black text-amber-200">{p.score}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
