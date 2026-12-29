// Gizli sekme / kota dolu gibi durumlarda localStorage hata fırlatabilir: hepsi sessizce yutulur.

export const SESSION_KEY = 'kimim:room'
export const PROFILE_KEY = 'kimim:profile'
export const BOARD_PREFIX = 'kimim:board:'

// Emulator modunda her sekme ayrı oyuncu olduğu için kayıtlar da sekmeye özel tutulur.
const store = (): Storage => (import.meta.env.VITE_USE_EMULATOR === 'true' ? sessionStorage : localStorage)

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = store().getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    store().setItem(key, JSON.stringify(value))
  } catch {
    /* yok say */
  }
}

export function removeKey(key: string): void {
  try {
    store().removeItem(key)
  } catch {
    /* yok say */
  }
}

/** `prefix` ile başlayan, `keep` dışındaki tüm anahtarları siler (eski turların board'ları). */
export function pruneKeys(prefix: string, keep: string): void {
  try {
    const stale: string[] = []
    for (let i = 0; i < store().length; i++) {
      const key = store().key(i)
      if (key && key.startsWith(prefix) && key !== keep) stale.push(key)
    }
    stale.forEach((k) => store().removeItem(k))
  } catch {
    /* yok say */
  }
}
