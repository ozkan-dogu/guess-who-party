import { onAuthStateChanged } from 'firebase/auth'
import { onValue, ref } from 'firebase/database'
import { useSyncExternalStore } from 'react'
import { auth, db, firebaseConfigured } from './firebase'

/**
 * Fotoğraflı avatarlar repoda durmaz: veritabanındaki `assets/avatars/{key}` altında
 * `{ label, image }` (image = data URL) olarak tutulur ve sadece giriş yapmış (oyunu açmış)
 * kullanıcılar okuyabilir. Yükleme: `npm run avatars:build` → Firebase Console'dan JSON içe aktarma.
 */
export interface PhotoAvatar {
  /** Oyuncu kaydında saklanan avatar id'si: `photo:<key>` */
  id: string
  label: string
  image: string
}

export const PHOTO_PREFIX = 'photo:'

type RawAssets = Record<string, { label?: unknown; image?: unknown }> | null

const EMPTY: PhotoAvatar[] = []
let photos: PhotoAvatar[] = EMPTY
const listeners = new Set<() => void>()
let started = false

function parse(raw: RawAssets): PhotoAvatar[] {
  return Object.entries(raw ?? {})
    .filter(([, v]) => typeof v?.label === 'string' && typeof v?.image === 'string' && v.image.startsWith('data:image/'))
    .map(([key, v]) => ({ id: `${PHOTO_PREFIX}${key}`, label: v.label as string, image: v.image as string }))
    .sort((a, b) => a.label.localeCompare(b.label, 'tr'))
}

function start() {
  if (started || !firebaseConfigured) return
  started = true
  let unsubscribe: (() => void) | null = null
  // Kurallar okuma için giriş istiyor: anonim giriş tamamlanınca dinlemeye başla.
  onAuthStateChanged(auth, (user) => {
    unsubscribe?.()
    unsubscribe = null
    if (!user) return
    unsubscribe = onValue(
      ref(db, 'assets/avatars'),
      (snap) => {
        photos = parse(snap.val() as RawAssets)
        listeners.forEach((l) => l())
      },
      () => {
        photos = EMPTY
        listeners.forEach((l) => l())
      },
    )
  })
}

function subscribe(listener: () => void) {
  start()
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Veritabanındaki fotoğraflı avatarlar (yüklenene kadar boş liste). */
export function usePhotoAvatars(): PhotoAvatar[] {
  return useSyncExternalStore(subscribe, () => photos, () => EMPTY)
}

export function isPhotoAvatar(avatarId: string): boolean {
  return avatarId.startsWith(PHOTO_PREFIX)
}
