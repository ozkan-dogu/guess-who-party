import { onValue, ref } from 'firebase/database'
import { useEffect, useState } from 'react'
import { db, firebaseConfigured } from './firebase'

/**
 * Sunucu saati: telefonların saatleri birkaç saniye farklı olabilir. Sıra süresi herkeste aynı
 * bitsin diye Firebase'in bildirdiği saat farkını (`.info/serverTimeOffset`) kullanıyoruz.
 */
let offset = 0
if (firebaseConfigured) {
  onValue(ref(db, '.info/serverTimeOffset'), (snap) => {
    offset = Number(snap.val()) || 0
  })
}

export function serverNow(): number {
  return Date.now() + offset
}

/** Kalan süre (ms); deadline null ise null. `tickMs` aralıkla yeniden çizer. */
export function useRemaining(deadline: number | null, tickMs = 250): number | null {
  const [now, setNow] = useState(serverNow)
  useEffect(() => {
    if (deadline === null) return
    const id = setInterval(() => setNow(serverNow()), tickMs)
    return () => clearInterval(id)
  }, [deadline, tickMs])
  return deadline === null ? null : deadline - now
}
