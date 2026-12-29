import { formatSeconds } from '../lib/format'
import { useArmedTap } from '../lib/hooks'
import { LAST_CHANCE_OPTIONS, TURN_SECONDS_OPTIONS, type Settings } from '../lib/types'


interface SettingsModalProps {
  settings: Settings
  /** Host (ya da host düştüyse herkes) değiştirebilir; diğerleri sadece görür. */
  editable: boolean
  onTurnSeconds: (seconds: number) => void
  onLastChance: (questions: number) => void
  onResetScores: () => void
  onClose: () => void
}

export function SettingsModal({ settings, editable, onTurnSeconds, onLastChance, onResetScores, onClose }: SettingsModalProps) {
  const reset = useArmedTap()
  return (
    <div className="safe-area fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-3xl border-2 border-amber-300/40 bg-gradient-to-b from-[#14532d] to-[#0b2018] p-5 shadow-2xl motion-safe:animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-black">⚙️ Ayarlar</h2>
          <button type="button" onClick={onClose} className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold active:scale-95">
            Kapat
          </button>
        </div>

        <section>
          <p className="font-bold">⏱️ Sıra süresi (kişi başı)</p>
          <p className="mb-2 text-sm text-amber-100/70">
            Sırası gelen bu süre içinde sırayı bitirmez ya da tahmin etmezse sıra otomatik olarak sonrakine geçer.
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {TURN_SECONDS_OPTIONS.map((s) => {
              const on = settings.turnSeconds === s
              return (
                <button
                  key={s}
                  type="button"
                  disabled={!editable}
                  aria-pressed={on}
                  onClick={() => onTurnSeconds(s)}
                  className={`rounded-xl py-2 text-sm font-extrabold transition active:scale-95 disabled:active:scale-100 ${
                    on ? 'bg-amber-300 text-amber-950' : 'bg-white/10'
                  } ${!editable && !on ? 'opacity-40' : ''}`}
                >
                  {formatSeconds(s)}
                </button>
              )
            })}
          </div>
        </section>

        <section className="mt-5">
          <p className="font-bold">⏳ Son kalan oyuncunun soru hakkı</p>
          <p className="mb-2 text-sm text-amber-100/70">
            Herkes tahmin edip tek kişi kalınca o kişi bu kadar soru sorabilir; haklar bitince tahmin etmek zorunda, etmezse 0
            puan. "Sınırsız" seçilirse son kalan istediği kadar soru sorabilir.
          </p>
          <div className="grid grid-cols-5 gap-2">
            {LAST_CHANCE_OPTIONS.map((q) => {
              const on = settings.lastChanceQuestions === q
              return (
                <button
                  key={q}
                  type="button"
                  disabled={!editable}
                  aria-pressed={on}
                  onClick={() => onLastChance(q)}
                  className={`rounded-xl py-2 text-sm font-extrabold transition active:scale-95 disabled:active:scale-100 ${
                    on ? 'bg-amber-300 text-amber-950' : 'bg-white/10'
                  } ${!editable && !on ? 'opacity-40' : ''}`}
                >
                  {q === 0 ? 'Sınırsız' : `${q} soru`}
                </button>
              )
            })}
          </div>
        </section>

        <section className="mt-5 rounded-2xl bg-black/25 p-3 text-sm text-amber-100/80">
          <p className="mb-1 font-bold text-white">🏆 Puanlama</p>
          <ul className="list-inside list-disc space-y-0.5">
            <li>İlk bilen oyuncu sayısı kadar puan alır, sonraki bilenler birer eksik (4 kişide 4-3-2-1).</li>
            <li>Yanlış tahmin eden o tur 0 puan alır.</li>
            <li>Tahmin eden (doğru ya da yanlış) tur bitene kadar bir daha sıra almaz.</li>
            <li>Tek kişi kalınca "son şans" başlar: sınırlı soru hakkı, sonra tahmin zorunlu.</li>
            <li>Herkes tahmin edince tur biter; puanlar turlar boyunca toplanır.</li>
          </ul>
        </section>

        {editable && (
          <button
            type="button"
            onClick={() => reset.tap(onResetScores)}
            className={`mt-4 w-full rounded-xl py-2 text-sm font-bold active:scale-95 ${reset.armed ? 'bg-rose-500' : 'bg-white/10 text-amber-100/80'}`}
          >
            {reset.armed ? 'Emin misin? Tüm puanlar sıfırlanacak' : '↺ Puanları sıfırla'}
          </button>
        )}
        {!editable && <p className="mt-4 text-center text-xs text-amber-100/60">Ayarları sadece host değiştirebilir.</p>}
      </div>
    </div>
  )
}
