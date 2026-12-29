import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { onDisconnect, onValue, ref, remove, set } from 'firebase/database'
import { useCallback, useEffect, useState } from 'react'
import { auth, db } from './firebase'
import { BOARD_PREFIX, pruneKeys, readJSON, writeJSON } from './storage'
import { normalizeRoom, type OnlineMap, type Room } from './types'

function authErrorMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? ''
  if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
    return 'Firebase Console → Authentication → Sign-in method → "Anonymous" girişini etkinleştir.'
  }
  if (code === 'auth/network-request-failed') return 'İnternet bağlantını kontrol et ve sayfayı yenile.'
  return `Giriş yapılamadı (${code || 'bilinmeyen hata'}).`
}

/**
 * Anonim giriş: uid = playerId. Firebase oturumu IndexedDB'de sakladığı için
 * sayfa yenilense de aynı oyuncu kimliği korunur.
 */
export function useAnonymousAuth(): { uid: string | null; error: string | null } {
  const [state, setState] = useState<{ uid: string | null; error: string | null }>({ uid: null, error: null })
  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        if (user) setState({ uid: user.uid, error: null })
        else signInAnonymously(auth).catch((e: unknown) => setState({ uid: null, error: authErrorMessage(e) }))
      }),
    [],
  )
  return state
}

/** undefined = yükleniyor, null = oda yok. */
export function useRoom(code: string | null): Room | null | undefined {
  const [state, setState] = useState<{ code: string | null; room: Room | null | undefined }>({
    code: null,
    room: undefined,
  })
  useEffect(() => {
    if (!code) return
    return onValue(
      ref(db, `rooms/${code}`),
      (snap) => setState({ code, room: snap.exists() ? normalizeRoom(snap.val()) : null }),
      () => setState({ code, room: null }),
    )
  }, [code])
  return state.code === code ? state.room : undefined
}

/**
 * Presence, oyuncu kaydından ayrı bir yolda tutulur (presence/{code}/{uid}).
 * Böylece telefon kilitlenip bağlantı koptuğunda oyuncu odadan silinmez, sadece "çevrimdışı" görünür;
 * odadan çıkmış birinin onDisconnect'i de oyuncu kaydını hayalet olarak geri yaratmaz.
 */
export function usePresence(code: string | null, uid: string | null): OnlineMap {
  const [state, setState] = useState<{ code: string | null; online: OnlineMap }>({ code: null, online: null })
  useEffect(() => {
    if (!code || !uid) return
    const myRef = ref(db, `presence/${code}/${uid}`)
    const unsubConnected = onValue(ref(db, '.info/connected'), (snap) => {
      if (snap.val() !== true) return
      // Her yeniden bağlanmada onDisconnect'i yeniden kur, sonra çevrimiçi yaz.
      onDisconnect(myRef)
        .remove()
        .then(() => set(myRef, true))
        .catch(() => {})
    })
    const unsubList = onValue(
      ref(db, `presence/${code}`),
      (snap) => setState({ code, online: (snap.val() as Record<string, boolean> | null) ?? {} }),
      () => setState({ code, online: null }),
    )
    return () => {
      unsubConnected()
      unsubList()
      onDisconnect(myRef)
        .cancel()
        .catch(() => {})
      remove(myRef).catch(() => {})
    }
  }, [code, uid])
  return state.code === code ? state.online : null
}

/** Presence henüz yüklenmediyse herkesi çevrimiçi say (yanlışlıkla "Atla" butonu yanıp sönmesin). */
export function isOnline(online: OnlineMap, id: string): boolean {
  return online === null || online[id] === true
}

/**
 * Kişisel board: kapatılan kart id'leri localStorage'da.
 * Anahtar roomCode + playerId + round içerir; yeni turda board otomatik temiz başlar,
 * eski turların anahtarları silinir.
 */
export function useBoard(storageKey: string, serverKnocked: string[] = []) {
  // Bu cihazda kayıt yoksa (ör. koltuk başka cihazdan devralındı) sunucudaki devrik kartlardan başla.
  const [closed, setClosed] = useState<Set<string>>(
    () => new Set(readJSON<string[] | null>(storageKey, null) ?? serverKnocked),
  )

  useEffect(() => {
    writeJSON(storageKey, [...closed])
  }, [storageKey, closed])

  useEffect(() => {
    pruneKeys(BOARD_PREFIX, storageKey)
  }, [storageKey])

  const toggle = useCallback((id: string) => {
    setClosed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const close = useCallback((id: string) => {
    setClosed((prev) => (prev.has(id) ? prev : new Set(prev).add(id)))
  }, [])

  const reset = useCallback(() => setClosed(new Set()), [])

  return { closed, toggle, close, reset }
}

/** Oyun sırasında ekranın kararmasını engeller (destekleyen tarayıcılarda; iOS 16.4+, Android Chrome). */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let cancelled = false
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (cancelled) await next.release()
        else lock = next
      } catch {
        /* düşük pil modu vb. */
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void acquire()
    }
    void acquire()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      lock?.release().catch(() => {})
    }
  }, [active])
}

/** İki dokunuşlu onay: ilk dokunuş "Emin misin?" durumuna geçer, birkaç saniye içinde ikinci dokunuş uygular. */
export function useArmedTap(timeoutMs = 2500) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), timeoutMs)
    return () => clearTimeout(t)
  }, [armed, timeoutMs])
  const tap = useCallback(
    (action: () => void) => {
      if (armed) {
        setArmed(false)
        action()
      } else {
        setArmed(true)
      }
    },
    [armed],
  )
  return { armed, tap }
}
