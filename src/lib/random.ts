/** Metinden sabit tohumlu sözde rastgele sayı üreteci (aynı tohum → hep aynı dizi). */
function seededRandom(seed: string): () => number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

/**
 * Tohuma göre karıştırır. Kişisel board sırası için `oyuncu + tur` tohumu kullanılır:
 * her oyuncunun ıstakası farklı dizilir, sayfa yenilense de aynı kalır.
 */
export function seededShuffle<T>(items: T[], seed: string): T[] {
  const rand = seededRandom(seed)
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
