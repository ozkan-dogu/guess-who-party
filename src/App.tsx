import { useCallback, useEffect, useState } from 'react'
import { GameScreen } from './components/GameScreen'
import { Lobby, WaitingRoom } from './components/Lobby'
import { RotateWarning } from './components/RotateWarning'
import { firebaseConfigured } from './lib/firebase'
import { useAnonymousAuth, usePresence, useRoom } from './lib/hooks'
import { useBackgroundMusic } from './lib/sound'
import { CODE_LENGTH, leaveRoom, normalizeCode } from './lib/roomService'
import { readJSON, removeKey, SESSION_KEY, writeJSON } from './lib/storage'

function Splash({ title, text }: { title?: string; text: string }) {
  return (
    <main className="safe-area grid min-h-dvh place-items-center p-6 text-center">
      <div className="max-w-md">
        <div className="mb-3 text-5xl motion-safe:animate-pulse">🎄</div>
        {title && <h1 className="mb-2 text-xl font-black">{title}</h1>}
        <p className="text-slate-300">{text}</p>
      </div>
    </main>
  )
}

function setUrlCode(code: string | null) {
  const url = new URL(location.href)
  if (code) url.searchParams.set('oda', code)
  else url.searchParams.delete('oda')
  history.replaceState(null, '', url)
}

/**
 * Kayıtlı oturum varsa odaya otomatik geri dön. Ama farklı bir odanın davet linkiyle
 * gelindiyse eski odaya değil, yeni koda yönlendir (eski oda haftalarca yaşayabilir).
 */
function initialSession(): { code: string | null; invite: string } {
  const invite = normalizeCode(new URLSearchParams(location.search).get('oda') ?? '')
  const saved = readJSON<string | null>(SESSION_KEY, null)
  if (invite.length === CODE_LENGTH && invite !== saved) return { code: null, invite }
  return { code: saved, invite }
}

function Game() {
  const { uid, error } = useAnonymousAuth()
  const [initial] = useState(initialSession)
  const [code, setCode] = useState<string | null>(initial.code)
  const [notice, setNotice] = useState<string | null>(null)
  const room = useRoom(uid ? code : null)
  const online = usePresence(code, uid)
  // Oyun ekranındayken (tur sürerken ve tur sonunda) kısık arka plan müziği.
  useBackgroundMusic(Boolean(code && room && room.status !== 'lobby' && uid && room.players[uid]))

  const enterRoom = useCallback((next: string) => {
    writeJSON(SESSION_KEY, next)
    setUrlCode(next)
    setNotice(null)
    setCode(next)
  }, [])

  const exitRoom = useCallback((message: string | null = null) => {
    removeKey(SESSION_KEY)
    setUrlCode(null)
    setCode(null)
    setNotice(message)
  }, [])

  const leave = useCallback(() => {
    if (!code || !uid) return
    // Çevrimdışıyken transaction bekleyebilir; arayüzü bekletme.
    leaveRoom(code, uid).catch(() => {})
    exitRoom()
  }, [code, uid, exitRoom])

  // Oda silindiyse ya da host beni çıkardıysa ana ekrana dön.
  useEffect(() => {
    if (!code || !uid || room === undefined) return
    // Harici (Firebase) duruma tepki: oturumu, URL'i ve presence aboneliğini temizlemek gerekiyor.
    // oxlint-disable-next-line react/set-state-in-effect
    if (room === null) exitRoom('Oda bulunamadı ya da kapandı.')
    else if (!room.players[uid]) exitRoom('Artık bu odada değilsin. Koltuğun başka bir cihazdan devralınmış olabilir; geri almak için oda koduyla tekrar katıl.')
  }, [code, uid, room, exitRoom])

  if (error) return <Splash title="Bağlantı hatası" text={error} />
  if (!uid) return <Splash text="Bağlanıyor…" />

  if (!code) return <Lobby uid={uid} initialJoinCode={initial.invite} notice={notice} onEnter={enterRoom} />
  if (!room || !room.players[uid]) return <Splash text="Odaya bağlanıyor…" />

  if (room.status === 'lobby') {
    return <WaitingRoom uid={uid} code={code} room={room} online={online} onLeave={leave} />
  }

  return (
    <>
      <GameScreen key={`${code}:${room.round}`} uid={uid} code={code} room={room} online={online} onLeave={leave} />
      <RotateWarning />
    </>
  )
}

export default function App() {
  if (!firebaseConfigured) {
    return (
      <Splash
        title="Firebase ayarları eksik"
        text="VITE_FIREBASE_* ortam değişkenlerini .env.local dosyasına (lokal) veya Vercel → Settings → Environment Variables'a (prod) ekle."
      />
    )
  }
  return <Game />
}
