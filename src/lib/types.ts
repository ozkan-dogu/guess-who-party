import { DEFAULT_AVATAR_ID, DEFAULT_CATEGORY_ID } from '../data/deck'

export type RoomStatus = 'lobby' | 'playing' | 'finished'

/** Turdaki tahmin sonucu: null = henüz tahmin etmedi (sırası gelir). */
export type Outcome = 'correct' | 'wrong' | null

export interface Player {
  name: string
  avatar: string
  color: string
  assignedCardId: string | null
  joinedAt: number
  /** Board'unda devirdiği kart sayısı: diğerleri uzaktan ıstakasında görür (hangi kartlar olduğu değil). */
  knocked: number
  /** Devirdiği kartlar: koltuk başka cihaza devredilince ıstaka aynen geri gelsin diye. */
  knockedIds: string[]
  /** Bu turdaki tahmin sonucu. Tahmin eden (doğru ya da yanlış) tur bitene kadar sıra almaz. */
  outcome: Outcome
  /** Doğru bilenler arasındaki sıra (1 = ilk bilen); bilmediyse 0. */
  rank: number
  /** Bu turda kazandığı puan. */
  roundPoints: number
  /** Odadaki tüm turların toplam puanı. */
  score: number
  /**
   * Koltuğun kalıcı kimliği (ilk katılan cihazın uid'si). Koltuk başka bir cihaza devredilse de
   * değişmez: kişisel ıstaka dizilişi ve uzaktan görünen mini ıstaka buna göre karışır.
   */
  seed: string
}

export interface LastGuess {
  playerId: string
  /** Tahmin edilen kart; son şans hakkı tahminsiz bittiyse boş. */
  cardId: string
  correct: boolean
  ts: number
  /** guess: tahmin etti; outOfChances: son kalan oyuncu soru hakkını tahmin etmeden bitirdi (0 puan). */
  reason: 'guess' | 'outOfChances'
}

export interface Settings {
  /** Kişi başı sıra süresi (saniye). 0 = süre yok. */
  turnSeconds: number
  /**
   * Tek kişi kalınca kaç soru hakkı var (0 = sınırsız). Haklar bitince tahmin etmek zorunda;
   * etmezse yanlış tahmin gibi 0 puan. Böylece son kalan sınırsız soruyla puanı garantileyemez.
   */
  lastChanceQuestions: number
}

export const TURN_SECONDS_OPTIONS = [0, 30, 45, 60, 90, 120]
export const LAST_CHANCE_OPTIONS = [1, 2, 3, 5, 0]
export const DEFAULT_SETTINGS: Settings = { turnSeconds: 60, lastChanceQuestions: 3 }

export interface Room {
  status: RoomStatus
  hostId: string
  turnOrder: string[]
  currentTurnIndex: number
  /** Mevcut sıranın başladığı an (sunucu saatiyle ms). Süre buna göre işler. */
  turnStartedAt: number
  lastGuess: LastGuess | null
  /** Şu an tahmin ekranını açmış oyuncu: herkese "X tahmin ediyor…" gösterilir. */
  guessing: { playerId: string; ts: number } | null
  /** Son kalan oyuncunun kalan soru hakkı; null = son şans modu başlamadı. */
  lastChanceLeft: number | null
  /** Son süre dolması: herkese "süresi doldu" bildirimi için. */
  lastTimeout: { playerId: string; ts: number } | null
  /** Her dağıtımda artar; kişisel board'un localStorage anahtarında kullanılır. */
  round: number
  createdAt: number
  settings: Settings
  /** Host'un lobide seçtiği kategoriler. */
  categories: string[]
  /** Bu turun kartları. Her oyuncu kendi ekranında bunları kendine özel karışık sırayla görür. */
  board: string[]
  players: Record<string, Player>
}

export interface Profile {
  name: string
  avatar: string
}

/** Online oyuncular haritası; null = presence verisi henüz yüklenmedi. */
export type OnlineMap = Record<string, boolean> | null

type StringList = string[] | Record<string, string>

type RawPlayer = Partial<Omit<Player, 'knockedIds'>> & { knockedIds?: StringList }

type RawRoom = Partial<Omit<Room, 'players' | 'turnOrder' | 'categories' | 'board' | 'settings'>> & {
  players?: Record<string, RawPlayer>
  turnOrder?: StringList
  categories?: StringList
  board?: StringList
  settings?: Partial<Settings>
}

/** RTDB diziyi bazen obje olarak döndürür (seyrek indeks); ikisini de diziye çevirir. */
function toList(value: StringList | undefined): string[] {
  return (Array.isArray(value) ? value : Object.values(value ?? {})).filter(Boolean)
}

/**
 * RTDB boş dizi/obje ve null alanları saklamaz; okurken eksik alanları doldurur.
 * Ayrıca transaction'da geri yazarken `undefined` değer kalmamasını garanti eder
 * (RTDB undefined içeren objeyi reddeder).
 */
export function normalizeRoom(value: unknown): Room {
  const raw = (value ?? {}) as RawRoom
  const players: Record<string, Player> = {}
  for (const [id, p] of Object.entries(raw.players ?? {})) {
    players[id] = {
      name: p.name ?? 'Oyuncu',
      avatar: p.avatar ?? DEFAULT_AVATAR_ID,
      color: p.color ?? '#f97316',
      assignedCardId: p.assignedCardId ?? null,
      joinedAt: p.joinedAt ?? 0,
      knocked: p.knocked ?? 0,
      knockedIds: toList(p.knockedIds as StringList | undefined),
      outcome: p.outcome ?? null,
      rank: p.rank ?? 0,
      roundPoints: p.roundPoints ?? 0,
      score: p.score ?? 0,
      seed: p.seed ?? id,
    }
  }
  const categories = toList(raw.categories)
  return {
    status: raw.status ?? 'lobby',
    hostId: raw.hostId ?? '',
    turnOrder: toList(raw.turnOrder),
    currentTurnIndex: raw.currentTurnIndex ?? 0,
    turnStartedAt: raw.turnStartedAt ?? 0,
    lastGuess: raw.lastGuess ? { ...raw.lastGuess, reason: raw.lastGuess.reason ?? 'guess' } : null,
    guessing: raw.guessing ?? null,
    lastChanceLeft: raw.lastChanceLeft ?? null,
    lastTimeout: raw.lastTimeout ?? null,
    round: raw.round ?? 0,
    createdAt: raw.createdAt ?? 0,
    settings: {
      turnSeconds: raw.settings?.turnSeconds ?? DEFAULT_SETTINGS.turnSeconds,
      lastChanceQuestions: raw.settings?.lastChanceQuestions ?? DEFAULT_SETTINGS.lastChanceQuestions,
    },
    categories: categories.length ? categories : [DEFAULT_CATEGORY_ID],
    board: toList(raw.board),
    players,
  }
}

export function sortedPlayerIds(room: Room): string[] {
  return Object.keys(room.players).sort((a, b) => room.players[a].joinedAt - room.players[b].joinedAt)
}

/** Puan tablosu sırası: toplam puan, sonra bu turdaki sıra. */
export function rankedPlayerIds(room: Room): string[] {
  return Object.keys(room.players).sort((a, b) => {
    const pa = room.players[a]
    const pb = room.players[b]
    return pb.score - pa.score || (pa.rank || 99) - (pb.rank || 99) || pa.joinedAt - pb.joinedAt
  })
}

/** Doğru bilen oyuncunun puanı: ilk bilen oyuncu sayısı kadar, sonrakiler birer eksik (en az 1). */
export function pointsForRank(rank: number, playerCount: number): number {
  return Math.max(1, playerCount - rank + 1)
}
