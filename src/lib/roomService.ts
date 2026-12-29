import { get, ref, runTransaction } from 'firebase/database'
import { BOARD_SIZE, buildPool, DEFAULT_CATEGORY_ID, getCategory, PLAYER_COLORS } from '../data/deck'
import { isPhotoAvatar } from './photoAvatars'
import { db } from './firebase'
import { serverNow } from './clock'
import {
  DEFAULT_SETTINGS,
  LAST_CHANCE_OPTIONS,
  normalizeRoom,
  pointsForRank,
  sortedPlayerIds,
  TURN_SECONDS_OPTIONS,
  type Player,
  type Profile,
  type Room,
} from './types'

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 4

/** Oda kodu: 3 haneli sayı (100-999). Söylemesi ve yazması kolay; oyun arkadaşlar arası. */
export const CODE_LENGTH = 3
/** Bu kadar eski odaların kodu yeni odaya verilebilir (1000 kod tükenmesin diye). */
const STALE_ROOM_MS = 12 * 60 * 60 * 1000

/** Kullanıcıya gösterilecek, beklenen oyun hataları. */
export class GameError extends Error {}

export function normalizeCode(input: string): string {
  return input.replace(/[^0-9]/g, '').slice(0, CODE_LENGTH)
}

function randomCode(): string {
  const [n] = crypto.getRandomValues(new Uint32Array(1))
  return String(100 + (n % 900)) // 100-999: baştaki sıfır karışıklığı olmasın
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const roomRef = (code: string) => ref(db, `rooms/${code}`)

/**
 * Oda üzerinde atomik değişiklik. Tüm yazmalar transaction ile yapılır; böylece
 * aynı anda iki kişinin "Sırayı Bitir"e basması ya da çift dokunma sırayı iki kez ilerletmez.
 *
 * mutate dönüşü: Room = yaz, null = odayı sil, undefined = değişiklik yok (iptal).
 * Dönen değer: odanın son hali (oda yoksa null).
 */
async function mutateRoom(code: string, mutate: (room: Room) => Room | null | undefined): Promise<Room | null> {
  const state: { error: GameError | null } = { error: null }
  const result = await runTransaction(
    roomRef(code),
    (current) => {
      state.error = null
      // İlk çağrı yerel önbellekle (çoğu zaman null) yapılır. null döndürmek, sunucuda veri varsa
      // transaction'ın gerçek veriyle tekrar çalışmasını sağlar; undefined döndürmek ise iptal ederdi.
      if (current === null) return null
      try {
        return mutate(normalizeRoom(current))
      } catch (e) {
        if (e instanceof GameError) {
          state.error = e
          return undefined
        }
        throw e
      }
    },
    { applyLocally: false },
  )
  if (state.error) throw state.error
  return result.snapshot.exists() ? normalizeRoom(result.snapshot.val()) : null
}

function requireRoom(room: Room | null): Room {
  if (!room) throw new GameError('Oda bulunamadı. Kodu kontrol et.')
  return room
}

function resetRoundState(p: Player): void {
  p.knocked = 0
  p.knockedIds = []
  p.outcome = null
  p.rank = 0
  p.roundPoints = 0
}

function clearCards(room: Room): void {
  for (const p of Object.values(room.players)) {
    p.assignedCardId = null
    resetRoundState(p)
  }
}

function toLobby(room: Room): Room {
  clearCards(room)
  return {
    ...room,
    status: 'lobby',
    turnOrder: [],
    currentTurnIndex: 0,
    lastGuess: null,
    lastTimeout: null,
    guessing: null,
    lastChanceLeft: null,
  }
}

function newPlayer(uid: string, profile: Profile, color: string, joinedAt: number): Player {
  return {
    name: profile.name,
    avatar: profile.avatar,
    color,
    assignedCardId: null,
    joinedAt,
    knocked: 0,
    knockedIds: [],
    outcome: null,
    rank: 0,
    roundPoints: 0,
    score: 0,
    seed: uid,
  }
}

/** Henüz tahmin etmemiş (sırası gelebilecek) oyuncu mu? */
function isActive(room: Room, id: string | undefined): boolean {
  return Boolean(id && room.players[id] && room.players[id].outcome === null)
}

/**
 * `startIdx`'ten başlayarak (dahil) sıradaki aktif oyuncuyu bulur ve sırayı ona verir.
 * Aktif kimse kalmadıysa tur biter. Tahmin etmiş (doğru/yanlış) oyuncular hep atlanır.
 */
function giveTurnFrom(room: Room, startIdx: number): Room {
  room.guessing = null
  const n = room.turnOrder.length
  for (let step = 0; step < n; step++) {
    const idx = (startIdx + step) % n
    if (isActive(room, room.turnOrder[idx])) {
      room.currentTurnIndex = idx
      room.turnStartedAt = serverNow()
      // Tek aktif oyuncu kaldıysa "son şans" başlar: sınırlı soru hakkı.
      const activeCount = room.turnOrder.filter((id) => isActive(room, id)).length
      if (activeCount === 1 && room.lastChanceLeft === null && room.settings.lastChanceQuestions > 0) {
        room.lastChanceLeft = room.settings.lastChanceQuestions
      }
      return room
    }
  }
  return { ...room, status: 'finished', guessing: null }
}

/**
 * Sırayı bitirme / süre dolması. Son şans modundaysa sıra aynı oyuncuda kalır ve bir hak düşer;
 * hak kalmamışken bitirilirse (ya da süre dolarsa) oyuncu tahmin etmemiş sayılır: 0 puan, tur biter.
 */
function endTurn(room: Room): Room {
  const currentId = room.turnOrder[room.currentTurnIndex]
  if (room.lastChanceLeft !== null && isActive(room, currentId)) {
    if (room.lastChanceLeft > 0) {
      room.lastChanceLeft -= 1
      room.turnStartedAt = serverNow()
      room.guessing = null
      return room
    }
    const me = room.players[currentId]
    me.outcome = 'wrong'
    me.rank = 0
    me.roundPoints = 0
    room.lastGuess = { playerId: currentId, cardId: '', correct: false, ts: serverNow(), reason: 'outOfChances' }
    return advanceTurn(room)
  }
  return advanceTurn(room)
}

const advanceTurn = (room: Room) => giveTurnFrom(room, room.currentTurnIndex + 1)

export async function createRoom(uid: string, profile: Profile): Promise<string> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const code = randomCode()
    const now = Date.now()
    const room: Room = {
      status: 'lobby',
      hostId: uid,
      turnOrder: [],
      currentTurnIndex: 0,
      turnStartedAt: 0,
      lastGuess: null,
      lastTimeout: null,
      round: 0,
      createdAt: now,
      settings: { ...DEFAULT_SETTINGS },
      guessing: null,
      lastChanceLeft: null,
      categories: [DEFAULT_CATEGORY_ID],
      board: [],
      players: { [uid]: newPlayer(uid, profile, PLAYER_COLORS[0], now) },
    }
    // Kod boşsa ya da 12 saatten eski bir odaya aitse al; değilse iptal et ve yeni kod dene.
    const result = await runTransaction(
      roomRef(code),
      (current: { createdAt?: number } | null) =>
        current === null || now - (current.createdAt ?? 0) > STALE_ROOM_MS ? room : undefined,
      { applyLocally: false },
    )
    if (result.committed) return code
  }
  throw new GameError('Oda oluşturulamadı, tekrar dene.')
}

/** Fotoğraflı avatarlar kişiye özel: aynı odada iki kişi aynı fotoğrafı seçemez. */
function assertPhotoFree(room: Room, uid: string, avatarId: string): void {
  if (!isPhotoAvatar(avatarId)) return
  const taken = Object.entries(room.players).find(([id, p]) => id !== uid && p.avatar === avatarId)
  if (taken) throw new GameError(`Bu fotoğrafı ${taken[1].name} seçmiş. Başka bir avatar seç.`)
}

export async function joinRoom(code: string, uid: string, profile: Profile): Promise<void> {
  const room = await mutateRoom(code, (room) => {
    assertPhotoFree(room, uid, profile.avatar)
    const existing = room.players[uid]
    if (existing) {
      // Sayfa yenilendi / tekrar katılıyor: oyuncuyu koru, lobideyse profili güncelle.
      if (room.status === 'lobby') {
        existing.name = profile.name
        existing.avatar = profile.avatar
      }
      return room
    }
    if (room.status === 'playing') throw new GameError('Bu odada tur devam ediyor. Tur bitince katılabilirsin.')
    if (Object.keys(room.players).length >= MAX_PLAYERS) throw new GameError('Oda dolu (en fazla 4 kişi).')
    const used = new Set(Object.values(room.players).map((p) => p.color))
    room.players[uid] = newPlayer(uid, profile, PLAYER_COLORS.find((c) => !used.has(c)) ?? PLAYER_COLORS[0], Date.now())
    return room
  })
  requireRoom(room)
}

/** Devralınabilecek (sahibi çevrimdışı) bir koltuk. */
export interface ReclaimableSeat {
  id: string
  player: Player
}

export interface JoinOptions {
  /** Bu cihaz zaten odada: normal katılım yeter. */
  alreadyIn: boolean
  /** Yeni oyuncu olarak katılınabilir mi (tur sürmüyor ve oda dolu değil). */
  canJoinNew: boolean
  seats: ReclaimableSeat[]
}

/**
 * Katılmadan önce odaya bakar: sahibi çevrimdışı olan koltukları listeler. Telefonu değişen, linki başka
 * tarayıcıda açan ya da depolaması silinen oyuncu kendi koltuğunu seçip kaldığı yerden devam edebilir.
 */
export async function getJoinOptions(code: string, uid: string): Promise<JoinOptions> {
  const [roomSnap, presenceSnap] = await Promise.all([get(roomRef(code)), get(ref(db, `presence/${code}`))])
  if (!roomSnap.exists()) throw new GameError('Oda bulunamadı. Kodu kontrol et.')
  const room = normalizeRoom(roomSnap.val())
  const online = (presenceSnap.val() as Record<string, boolean> | null) ?? {}
  const seats = sortedPlayerIds(room)
    .filter((id) => id !== uid && !online[id])
    .map((id) => ({ id, player: room.players[id] }))
  return {
    alreadyIn: Boolean(room.players[uid]),
    canJoinNew: room.status !== 'playing' && Object.keys(room.players).length < MAX_PLAYERS,
    seats,
  }
}

/**
 * Koltuğu bu cihaza devreder: kart, puan, tahmin sonucu, sıra ve host'luk aynen korunur.
 * Eski cihaz geri gelirse kendini odada bulamaz ve ana ekrana döner.
 */
export async function reclaimSeat(code: string, uid: string, seatId: string): Promise<void> {
  // Çevrimiçi birinin koltuğu kapılmasın (son anda geri bağlanmış olabilir).
  const presence = await get(ref(db, `presence/${code}/${seatId}`))
  if (presence.val() === true) throw new GameError('Bu oyuncu şu an çevrimiçi; koltuğu devralınamaz.')
  const room = await mutateRoom(code, (room) => {
    if (room.players[uid]) return room // zaten odadayım
    const seat = room.players[seatId]
    if (!seat) throw new GameError('Bu koltuk artık yok (oyuncu odadan çıkmış olabilir).')
    room.players[uid] = { ...seat, seed: seat.seed || seatId }
    delete room.players[seatId]
    room.turnOrder = room.turnOrder.map((id) => (id === seatId ? uid : id))
    if (room.hostId === seatId) room.hostId = uid
    if (room.lastGuess?.playerId === seatId) room.lastGuess = { ...room.lastGuess, playerId: uid }
    if (room.lastTimeout?.playerId === seatId) room.lastTimeout = { ...room.lastTimeout, playerId: uid }
    return room
  })
  requireRoom(room)
}

/** Host'un kategori seçimi (lobide ya da tur bitiminde). */
export async function setCategories(code: string, categoryIds: string[]): Promise<void> {
  const valid = categoryIds.filter((id) => getCategory(id))
  if (valid.length === 0) throw new GameError('En az bir kategori seç.')
  await mutateRoom(code, (room) => {
    if (room.status === 'playing') throw new GameError('Tur sürerken kategori değişmez.')
    room.categories = valid
    return room
  })
}

/** Tahmin ekranı açıldı/kapandı: herkese "X tahmin ediyor…" gösterilsin. */
export async function setGuessing(code: string, uid: string, active: boolean): Promise<void> {
  await mutateRoom(code, (room) => {
    if (room.status !== 'playing' || room.turnOrder[room.currentTurnIndex] !== uid) return undefined
    if (active === (room.guessing?.playerId === uid)) return undefined
    room.guessing = active ? { playerId: uid, ts: serverNow() } : null
    return room
  })
}

/** Ayarlar: son kalan oyuncunun soru hakkı (0 = sınırsız). */
export async function setLastChanceQuestions(code: string, questions: number): Promise<void> {
  if (!LAST_CHANCE_OPTIONS.includes(questions)) throw new GameError('Geçersiz değer.')
  await mutateRoom(code, (room) => {
    if (room.status === 'playing') throw new GameError('Tur sürerken ayar değişmez.')
    room.settings = { ...room.settings, lastChanceQuestions: questions }
    return room
  })
}

/** Ayarlar: kişi başı sıra süresi. */
export async function setTurnSeconds(code: string, seconds: number): Promise<void> {
  if (!TURN_SECONDS_OPTIONS.includes(seconds)) throw new GameError('Geçersiz süre.')
  await mutateRoom(code, (room) => {
    if (room.status === 'playing') throw new GameError('Tur sürerken ayar değişmez.')
    room.settings = { ...room.settings, turnSeconds: seconds }
    return room
  })
}

export async function resetScores(code: string): Promise<void> {
  await mutateRoom(code, (room) => {
    if (room.status === 'playing') throw new GameError('Tur sürerken puanlar sıfırlanmaz.')
    for (const p of Object.values(room.players)) {
      p.score = 0
      p.rank = 0
      p.roundPoints = 0
      p.outcome = null
    }
    return room
  })
}

/**
 * İlk dağıtım ve "Yeni Tur" aynı fonksiyon. Seçili kategorilerin havuzundan rastgele en fazla 24 kartlık
 * board kurar ve her oyuncuya board'dan farklı bir kart verir (iki kişi asla aynı kartı almaz).
 * Toplam puanlar korunur.
 */
export async function startGame(code: string): Promise<void> {
  await mutateRoom(code, (room) => {
    if (room.status === 'playing') return undefined // çift dokunma / iki kişi aynı anda bastı
    const ids = sortedPlayerIds(room)
    if (ids.length < MIN_PLAYERS) throw new GameError('En az 2 oyuncu gerekli.')
    const pool = buildPool(room.categories)
    if (pool.length < ids.length) throw new GameError('Seçili kategorilerde yeterli kart yok.')
    const board = shuffle(pool)
      .slice(0, BOARD_SIZE)
      .map((c) => c.id)
    // Her oyuncuya farklı kart; mümkünse bir önceki turdaki kartını tekrar vermez.
    const deck = shuffle(board)
    const used = new Set<string>()
    for (const id of ids) {
      const previous = room.players[id].assignedCardId
      const pick = deck.find((c) => !used.has(c) && c !== previous) ?? deck.find((c) => !used.has(c))
      if (!pick) throw new GameError('Seçili kategorilerde yeterli kart yok.')
      used.add(pick)
      room.players[id].assignedCardId = pick
      resetRoundState(room.players[id])
    }
    const round = room.round + 1
    return {
      ...room,
      status: 'playing',
      turnOrder: ids,
      currentTurnIndex: (round - 1) % ids.length, // her tur başlayan kişi değişir
      turnStartedAt: serverNow(),
      lastGuess: null,
      lastTimeout: null,
      guessing: null,
      lastChanceLeft: null,
      board,
      round,
    }
  })
}

export const resetRound = startGame

/**
 * Sırayı sıradaki aktif oyuncuya geçirir. Beklenen tur/sıra/başlangıç anı eşleşmezse (bayat dokunma,
 * aynı anda iki istemcinin süre dolumu bildirmesi) hiçbir şey yapmaz.
 */
export async function nextTurn(
  code: string,
  expected: { round: number; index: number; startedAt: number },
  reason: 'manual' | 'timeout' = 'manual',
): Promise<void> {
  await mutateRoom(code, (room) => {
    if (
      room.status !== 'playing' ||
      room.round !== expected.round ||
      room.currentTurnIndex !== expected.index ||
      room.turnStartedAt !== expected.startedAt
    ) {
      return undefined
    }
    if (reason === 'timeout') {
      if (serverNow() < room.turnStartedAt + room.settings.turnSeconds * 1000) return undefined
      room.lastTimeout = { playerId: room.turnOrder[room.currentTurnIndex], ts: serverNow() }
    }
    return endTurn(room)
  })
}

/**
 * Tahmin. Doğruysa bilme sırasına göre puan alır (ilk bilen en çok); yanlışsa 0 puan.
 * Her iki durumda da oyuncu bu tur bir daha sıra almaz. Herkes tahmin edince tur biter.
 */
export async function submitGuess(code: string, uid: string, cardId: string): Promise<boolean> {
  const room = await mutateRoom(code, (room) => {
    if (room.status !== 'playing') throw new GameError('Tur aktif değil.')
    if (room.turnOrder[room.currentTurnIndex] !== uid) throw new GameError('Sıra sende değil.')
    const me = room.players[uid]
    if (!me || me.outcome !== null) throw new GameError('Bu tur zaten tahmin ettin.')
    const correct = me.assignedCardId === cardId
    if (correct) {
      const rank = Object.values(room.players).filter((p) => p.outcome === 'correct').length + 1
      me.outcome = 'correct'
      me.rank = rank
      me.roundPoints = pointsForRank(rank, room.turnOrder.length)
      me.score += me.roundPoints
    } else {
      me.outcome = 'wrong'
      me.rank = 0
      me.roundPoints = 0
    }
    room.lastGuess = { playerId: uid, cardId, correct, ts: serverNow(), reason: 'guess' }
    return advanceTurn(room)
  })
  return requireRoom(room).lastGuess?.correct === true
}

export async function backToLobby(code: string): Promise<void> {
  await mutateRoom(code, (room) => (room.status === 'lobby' ? undefined : toLobby(room)))
}

/** Oyuncu ayrılır ya da host çıkarır. Son kişi çıkarsa oda silinir. */
export async function leaveRoom(code: string, uid: string): Promise<void> {
  await mutateRoom(code, (room) => {
    if (!room.players[uid]) return undefined
    delete room.players[uid]
    const remaining = sortedPlayerIds(room)
    if (remaining.length === 0) return null

    if (room.hostId === uid) room.hostId = remaining[0]

    const idx = room.turnOrder.indexOf(uid)
    if (idx === -1) return room
    const currentId = room.turnOrder[room.currentTurnIndex]
    room.turnOrder.splice(idx, 1)
    if (room.status !== 'playing') return room
    // Tek kişi kaldı: tur oynanamaz, lobiye dön.
    if (room.turnOrder.length < MIN_PLAYERS) return toLobby(room)
    if (currentId === uid) return giveTurnFrom(room, idx % room.turnOrder.length) // sıra çıkandaydı
    room.currentTurnIndex = Math.max(0, room.turnOrder.indexOf(currentId))
    return room
  })
}

/**
 * Devrilen kart sayısını bildirir (sadece kendi oyuncu kaydı). Oyuncu odadan çıkarıldıysa
 * kaydı hayalet olarak yeniden yaratmamak için transaction ile ve kayıt varken yazar.
 */
export async function reportKnocked(code: string, uid: string, knockedIds: string[]): Promise<void> {
  const knocked = knockedIds.length
  await runTransaction(ref(db, `rooms/${code}/players/${uid}`), (current: Record<string, unknown> | null) =>
    current === null ? undefined : { ...current, knocked, knockedIds },
  )
}
