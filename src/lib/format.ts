/** Sıra süresi etiketi: 0 → "Süresiz", 90 → "1 dk 30 sn". */
export function formatSeconds(s: number): string {
  if (s === 0) return 'Süresiz'
  return s < 60 ? `${s} sn` : s % 60 === 0 ? `${s / 60} dk` : `${Math.floor(s / 60)} dk ${s % 60} sn`
}
