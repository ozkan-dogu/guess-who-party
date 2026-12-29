import { useState } from 'react'
import { AVATARS, DEFAULT_AVATAR_ID, type AvatarOption } from '../data/deck'
import { isPhotoAvatar, usePhotoAvatars } from '../lib/photoAvatars'
import { isOnline } from '../lib/hooks'
import {
  CODE_LENGTH,
  createRoom,
  GameError,
  getJoinOptions,
  joinRoom,
  reclaimSeat,
  leaveRoom,
  MAX_PLAYERS,
  MIN_PLAYERS,
  normalizeCode,
  resetScores,
  setCategories,
  setLastChanceQuestions,
  setTurnSeconds,
  startGame,
  type JoinOptions,
} from '../lib/roomService'
import { PROFILE_KEY, readJSON, writeJSON } from '../lib/storage'
import { sortedPlayerIds, type OnlineMap, type Profile, type Room } from '../lib/types'
import { Avatar, AvatarFace } from './Avatar'
import { CategoryPicker } from './CategoryPicker'
import { formatSeconds } from '../lib/format'
import { SettingsModal } from './SettingsModal'

const NAME_MAX = 12

function errorText(e: unknown): string {
  if (e instanceof GameError) return e.message
  console.error(e)
  return 'Bir şeyler ters gitti. İnternet bağlantını kontrol edip tekrar dene.'
}

const primaryBtn =
  'rounded-2xl bg-amber-300 px-5 py-3 text-base font-extrabold text-slate-900 shadow-lg shadow-amber-500/20 transition active:scale-95 disabled:opacity-40'
const secondaryBtn =
  'rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-base font-bold transition active:scale-95 disabled:opacity-40'

/* ------------------------------------------------------------------ */
/* Ana ekran: isim + avatar, Oda Oluştur / Kodla Katıl                 */
/* ------------------------------------------------------------------ */

interface LobbyProps {
  uid: string
  initialJoinCode: string
  notice: string | null
  onEnter: (code: string) => void
}

export function Lobby({ uid, initialJoinCode, notice, onEnter }: LobbyProps) {
  const [profile, setProfile] = useState<Profile>(() => {
    const saved = readJSON<Profile>(PROFILE_KEY, { name: '', avatar: DEFAULT_AVATAR_ID })
    // Eski sürümden kalan (artık olmayan) avatar id'si varsa varsayılana dön.
    const known = AVATARS.some((a) => a.id === saved.avatar) || isPhotoAvatar(saved.avatar)
    return known ? saved : { ...saved, avatar: DEFAULT_AVATAR_ID }
  })
  const photos = usePhotoAvatars()
  const options: AvatarOption[] = [
    ...photos.map((p) => ({ id: p.id, label: p.label, image: p.image, emoji: '🙂' })),
    ...AVATARS,
  ]
  const [joinCode, setJoinCode] = useState(initialJoinCode)
  const [busy, setBusy] = useState<'create' | 'join' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [choice, setChoice] = useState<{ code: string; options: JoinOptions } | null>(null)

  const name = profile.name.trim()
  const nameOk = name.length > 0
  const clean: Profile = { name: name.slice(0, NAME_MAX), avatar: profile.avatar }

  async function run(kind: 'create' | 'join') {
    // Koltuk devralan kişinin ad yazması gerekmez; ad sadece yeni oyuncu olurken şart.
    if (!nameOk && kind === 'create') {
      setError('Önce adını yaz.')
      return
    }
    if (nameOk) writeJSON(PROFILE_KEY, clean)
    setBusy(kind)
    setError(null)
    try {
      if (kind === 'create') {
        onEnter(await createRoom(uid, clean))
        return
      }
      const code = normalizeCode(joinCode)
      if (code.length !== CODE_LENGTH) throw new GameError('Oda kodu 3 haneli bir sayı olmalı.')
      const options = await getJoinOptions(code, uid)
      if (options.alreadyIn || options.seats.length === 0) {
        if (!options.alreadyIn && !nameOk) throw new GameError('Önce adını yaz.')
        await joinRoom(code, uid, clean)
        onEnter(code)
        return
      }
      // Odada çevrimdışı oyuncular var: belki bu kişi onlardan biri. Seçtir.
      setChoice({ code, options })
      setBusy(null)
    } catch (e) {
      setError(errorText(e))
      setBusy(null)
    }
  }

  async function chooseSeat(seatId: string | null) {
    if (!choice) return
    if (seatId === null && !nameOk) {
      setError('Yeni oyuncu olarak katılmak için önce adını yaz.')
      setChoice(null)
      return
    }
    setBusy('join')
    setError(null)
    try {
      if (seatId) await reclaimSeat(choice.code, uid, seatId)
      else await joinRoom(choice.code, uid, clean)
      onEnter(choice.code)
    } catch (e) {
      setError(errorText(e))
      setBusy(null)
      setChoice(null)
    }
  }

  return (
    <main className="safe-area min-h-dvh overflow-y-auto">
      <div className="mx-auto flex min-h-dvh max-w-4xl flex-col justify-center gap-4 p-4">
        <header className="text-center">
          <h1 className="text-4xl font-black tracking-tight">
            🎄 Kimim Ben? <span className="text-amber-300">✨</span>
          </h1>
          <p className="mt-1 text-slate-300">2–4 kişilik yılbaşı tahmin oyunu</p>
        </header>

        {notice && (
          <p className="mx-auto rounded-xl bg-sky-500/20 px-4 py-2 text-center text-sm text-sky-100">{notice}</p>
        )}

        <div className="grid gap-4 landscape:grid-cols-2">
          <section className="rounded-3xl border border-white/10 bg-white/5 p-4">
            <label className="block text-sm font-bold text-slate-300" htmlFor="name">
              Adın
            </label>
            <input
              id="name"
              value={profile.name}
              maxLength={NAME_MAX}
              autoComplete="nickname"
              enterKeyHint="done"
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              placeholder="Örn. Deniz"
              // 16px altı font iOS'ta odaklanınca sayfayı zoom'lar.
              className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950/60 px-4 py-3 text-base font-bold outline-none focus:border-amber-300"
            />
            <p className="mt-3 text-sm font-bold text-slate-300">Avatarın</p>
            <div className="mt-1 grid grid-cols-6 gap-2">
              {options.map((a) => {
                const selected = profile.avatar === a.id
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-label={a.label}
                    aria-pressed={selected}
                    // Fotoğraflı avatar seçilince ad boşsa (ya da başka bir fotoğrafın adıysa) kişinin adını doldur.
                    onClick={() =>
                      setProfile((p) => {
                        const autoName = !p.name.trim() || photos.some((x) => x.label === p.name.trim())
                        return { name: a.image && autoName ? a.label : p.name, avatar: a.id }
                      })
                    }
                    className={`relative grid aspect-square place-items-center rounded-2xl text-3xl transition active:scale-90 ${
                      selected ? 'bg-amber-300/90 ring-4 ring-amber-200' : 'bg-white/10'
                    } ${a.image ? 'col-span-1 p-1' : ''}`}
                  >
                    {a.image ? (
                      <>
                        <span className="relative block aspect-square w-full overflow-hidden rounded-full">
                          <AvatarFace option={a} />
                        </span>
                        <span className="absolute inset-x-0 bottom-0 truncate rounded-b-2xl bg-black/55 text-[10px] font-bold text-white">
                          {a.label}
                        </span>
                      </>
                    ) : (
                      a.emoji
                    )}
                  </button>
                )
              })}
            </div>
          </section>

          <section className="flex flex-col justify-center gap-4 rounded-3xl border border-white/10 bg-white/5 p-4">
            <button type="button" className={primaryBtn} disabled={busy !== null} onClick={() => run('create')}>
              {busy === 'create' ? 'Oluşturuluyor…' : '🎁 Oda Oluştur'}
            </button>
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <span className="h-px flex-1 bg-white/15" /> veya <span className="h-px flex-1 bg-white/15" />
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void run('join')
              }}
            >
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(normalizeCode(e.target.value))}
                placeholder="123"
                aria-label="Oda kodu"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={CODE_LENGTH}
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                className="w-0 min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950/60 px-4 py-3 text-center text-xl font-black tracking-[0.5em] outline-none focus:border-amber-300"
              />
              <button type="submit" className={secondaryBtn} disabled={busy !== null || joinCode.length !== CODE_LENGTH}>
                {busy === 'join' ? '…' : 'Katıl'}
              </button>
            </form>
            {error && <p className="text-center text-sm font-bold text-rose-300">{error}</p>}
          </section>
        </div>
      </div>

      {choice && (
        <SeatChooser
          options={choice.options}
          typedName={name}
          busy={busy !== null}
          onChoose={chooseSeat}
          onCancel={() => setChoice(null)}
        />
      )}
    </main>
  )
}

/* ------------------------------------------------------------------ */
/* Koltuğu geri al: çevrimdışı oyuncunun yerine devam et                */
/* ------------------------------------------------------------------ */

interface SeatChooserProps {
  options: JoinOptions
  typedName: string
  busy: boolean
  onChoose: (seatId: string | null) => void
  onCancel: () => void
}

function SeatChooser({ options, typedName, busy, onChoose, onCancel }: SeatChooserProps) {
  const norm = (v: string) => v.trim().toLocaleLowerCase('tr')
  // Yazdığı adla eşleşen koltuk en üstte.
  const seats = [...options.seats].sort(
    (a, b) => Number(norm(b.player.name) === norm(typedName)) - Number(norm(a.player.name) === norm(typedName)),
  )
  return (
    <div className="safe-area fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border-2 border-amber-300/40 bg-gradient-to-b from-[#14532d] to-[#0b2018] p-5 shadow-2xl motion-safe:animate-pop">
        <h2 className="text-2xl font-black">🪑 Koltuğunu geri al</h2>
        <p className="mt-1 text-sm text-amber-100/80">
          Bu odada şu an bağlı olmayan oyuncular var. Daha önce bu odadaysan (telefon değiştirdin, tarayıcı kapandı, linki
          başka uygulamada açtın…) kendi koltuğunu seç: kartın, puanın ve sıran olduğu gibi kalır.
        </p>

        <ul className="mt-4 flex flex-col gap-2">
          {seats.map(({ id, player }) => {
            const match = typedName !== '' && norm(player.name) === norm(typedName)
            return (
              <li key={id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onChoose(id)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition active:scale-[0.98] disabled:opacity-50 ${
                    match ? 'bg-amber-300 text-amber-950' : 'bg-white/10'
                  }`}
                >
                  <Avatar player={player} offline className="w-11 text-2xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-extrabold">{player.name} olarak devam et</span>
                    <span className={`block text-xs ${match ? 'text-amber-900' : 'text-amber-100/70'}`}>
                      {match ? 'Bu sen misin? · ' : ''}çevrimdışı · ⭐ {player.score} puan
                    </span>
                  </span>
                  <span className="text-xl" aria-hidden>
                    →
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="mt-4 flex flex-col gap-2">
          {options.canJoinNew ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onChoose(null)}
              className="rounded-2xl border border-white/20 bg-white/5 py-3 font-bold active:scale-[0.98] disabled:opacity-50"
            >
              Hayır, yeni oyuncu olarak katıl{typedName ? ` (${typedName})` : ''}
            </button>
          ) : (
            <p className="rounded-2xl bg-black/25 px-3 py-2 text-center text-xs text-amber-100/70">
              Tur sürüyor: yeni oyuncu katılamaz, sadece bir koltuk devralınabilir.
            </p>
          )}
          <button type="button" onClick={onCancel} className="text-sm text-amber-100/60 underline underline-offset-4">
            Vazgeç
          </button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Bekleme odası: kod paylaş, oyuncular, host "Oyunu Başlat"            */
/* ------------------------------------------------------------------ */

interface WaitingRoomProps {
  uid: string
  code: string
  room: Room
  online: OnlineMap
  onLeave: () => void
}

export function WaitingRoom({ uid, code, room, online, onLeave }: WaitingRoomProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const ids = sortedPlayerIds(room)
  const isHost = room.hostId === uid
  // Host'un telefonu kapandıysa oyun kilitlenmesin: herkes başlatabilir.
  const canControl = isHost || !isOnline(online, room.hostId)
  const enough = ids.length >= MIN_PLAYERS

  async function share() {
    const url = `${location.origin}/?oda=${code}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Kimim Ben?', text: `Oda kodu: ${code}`, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* kullanıcı paylaşımı iptal etti */
    }
  }

  async function start() {
    setBusy(true)
    setError(null)
    try {
      await startGame(code)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="safe-area min-h-dvh overflow-y-auto">
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-3 p-3">
        <div className="grid gap-3 landscape:grid-cols-[1fr_1.5fr]">
          <section className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-300">Oda kodu</p>
                <p className="text-4xl leading-none font-black tracking-[0.15em] text-amber-300">{code}</p>
              </div>
              <button type="button" className={`${secondaryBtn} !px-3 !py-2 !text-sm`} onClick={share}>
                {copied ? 'Kopyalandı ✓' : '🔗 Paylaş'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="flex items-center justify-between rounded-2xl bg-black/25 px-3 py-2 text-left active:scale-[0.98]"
            >
              <span className="text-sm font-extrabold">⚙️ Ayarlar</span>
              <span className="text-xs text-amber-100/80">
                ⏱️ {formatSeconds(room.settings.turnSeconds)} / sıra · {room.round > 0 ? `${room.round} tur oynandı` : 'puanlama'}
              </span>
            </button>

            <p className="text-xs font-bold text-slate-300">
              Oyuncular ({ids.length}/{MAX_PLAYERS})
            </p>
            <ul className="grid grid-cols-2 gap-2">
              {Array.from({ length: MAX_PLAYERS }, (_, i) => {
                const id = ids[i]
                const p = id ? room.players[id] : null
                if (!p) {
                  return (
                    <li
                      key={`empty-${i}`}
                      className="flex h-12 items-center justify-center rounded-2xl border border-dashed border-white/15 text-xs text-slate-500"
                    >
                      Boş
                    </li>
                  )
                }
                const offline = !isOnline(online, id)
                return (
                  <li key={id} className="flex h-12 items-center gap-2 rounded-2xl bg-white/10 px-2">
                    <Avatar player={p} offline={offline} className="w-9 text-xl" />
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-sm font-bold">
                        {p.name}
                        {id === uid && <span className="text-slate-400"> (sen)</span>}
                      </p>
                      <p className="text-[10px] font-bold text-amber-300">
                        {id === room.hostId && '👑 Host '}
                        {room.round > 0 && <span className="text-amber-100/80">⭐ {p.score} puan</span>}
                      </p>
                    </div>
                    {canControl && id !== uid && (
                      <button
                        type="button"
                        aria-label={`${p.name} oyuncusunu çıkar`}
                        className="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs text-slate-300 active:scale-90"
                        onClick={() => leaveRoom(code, id).catch((e: unknown) => setError(errorText(e)))}
                      >
                        ✕
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
            <button
              type="button"
              className="mt-auto text-sm text-slate-400 underline underline-offset-4"
              onClick={onLeave}
            >
              Odadan çık
            </button>
          </section>

          <section className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 p-3">
            <CategoryPicker
              selected={room.categories}
              editable={canControl}
              onChange={(next) => setCategories(code, next).catch((e: unknown) => setError(errorText(e)))}
            />
            {canControl ? (
              <button type="button" className={primaryBtn} disabled={!enough || busy} onClick={start}>
                {busy ? 'Kartlar dağıtılıyor…' : enough ? '🎲 Oyunu Başlat' : 'En az 2 oyuncu gerekli'}
              </button>
            ) : (
              <p className="rounded-2xl bg-white/5 py-3 text-center text-slate-300">
                Host kategorileri seçiyor, oyunu başlatması bekleniyor…
              </p>
            )}
            {error && <p className="text-center text-sm font-bold text-rose-300">{error}</p>}
            <p className="text-center text-xs text-slate-400">Oyun başlayınca telefonu yatay çevir 📱↔️</p>
          </section>
        </div>
      </div>
      {settingsOpen && (
        <SettingsModal
          settings={room.settings}
          editable={canControl}
          onTurnSeconds={(sec) => setTurnSeconds(code, sec).catch((e: unknown) => setError(errorText(e)))}
          onLastChance={(q) => setLastChanceQuestions(code, q).catch((e: unknown) => setError(errorText(e)))}
          onResetScores={() => resetScores(code).catch((e: unknown) => setError(errorText(e)))}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </main>
  )
}
