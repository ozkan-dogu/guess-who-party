import { useEffect, useSyncExternalStore } from 'react'
import { readJSON, writeJSON } from './storage'

/**
 * Tüm sesler Web Audio ile burada sentezlenir: ses dosyası, indirme ya da lisans yok.
 * Tarayıcılar sesi ancak bir dokunuştan sonra açar; ilk dokunuşta AudioContext uyandırılır.
 * Not: iPhone sessiz moddayken web sesleri çalmayabilir.
 */

export interface SoundSettings {
  sfx: boolean
  music: boolean
}

const KEY = 'kimim:sound'
let settings: SoundSettings = { sfx: true, music: true, ...readJSON<Partial<SoundSettings>>(KEY, {}) }
const listeners = new Set<() => void>()

export function useSoundSettings(): SoundSettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => settings,
  )
}

export function setSoundSettings(patch: Partial<SoundSettings>) {
  settings = { ...settings, ...patch }
  writeJSON(KEY, settings)
  listeners.forEach((l) => l())
  if (patch.music === false) music.stop()
}

/* ------------------------------------------------------------------ */
/* Ses motoru                                                          */
/* ------------------------------------------------------------------ */

let ctx: AudioContext | null = null
let master: GainNode | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.8
    master.connect(ctx.destination)
    if (import.meta.env.DEV) attachDevMeter(ctx, master)
  }
  return ctx
}

/**
 * Sadece geliştirmede: çıkışa seviye ölçer bağlar ve testler için `window.__sound` açar
 * (ses duymadan "gerçekten ses çıkıyor mu" doğrulamak için).
 */
function attachDevMeter(c: AudioContext, out: GainNode) {
  const analyser = c.createAnalyser()
  analyser.fftSize = 2048
  out.connect(analyser)
  const buf = new Float32Array(analyser.fftSize)
  let peak = 0
  setInterval(() => {
    analyser.getFloatTimeDomainData(buf)
    for (const v of buf) peak = Math.max(peak, Math.abs(v))
  }, 20)
  Object.assign(window, {
    __sound: {
      state: () => c.state,
      /** Son çağrıdan beri ölçülen en yüksek seviye (0-1) ve sıfırlama. */
      takePeak: () => {
        const p = peak
        peak = 0
        return p
      },
      sfx,
      music,
    },
  })
}

/** İlk dokunuşta sesi aç (tarayıcıların otomatik oynatma kuralı). */
function unlock() {
  const c = audio()
  if (c && c.state !== 'running') void c.resume()
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock, { passive: true })
  window.addEventListener('keydown', unlock)
}

interface ToneOptions {
  freq: number
  at?: number
  dur: number
  type?: OscillatorType
  gain?: number
  slideTo?: number
  attack?: number
  /** Ses yolu: müzik kendi kısık kanalından çalar. */
  out?: AudioNode
}

function tone({ freq, at = 0, dur, type = 'sine', gain = 0.2, slideTo, attack = 0.005, out }: ToneOptions) {
  const c = audio()
  if (!c || !master) return
  const t = c.currentTime + at
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(out ?? master)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

function noise(at: number, dur: number, gain: number, freq = 1800) {
  const c = audio()
  if (!c || !master) return
  const t = c.currentTime + at
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  const src = c.createBufferSource()
  src.buffer = buf
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = freq
  const g = c.createGain()
  g.gain.value = gain
  src.connect(filter).connect(g).connect(master)
  src.start(t)
}

const note = (semitonesFromA4: number) => 440 * 2 ** (semitonesFromA4 / 12)
// Sık kullanılan notalar (A4 = 0)
const C5 = note(3)
const E5 = note(7)
const G5 = note(10)
const C6 = note(15)
const E6 = note(19)

function play(fn: () => void) {
  if (!settings.sfx) return
  const c = audio()
  if (!c || c.state !== 'running') return
  fn()
}

/** Ses efektleri */
export const sfx = {
  /** Kart devirme: yumuşak tahta "tok" */
  knock: () =>
    play(() => {
      tone({ freq: 220, dur: 0.09, type: 'triangle', gain: 0.18, slideTo: 140 })
      noise(0, 0.04, 0.08, 900)
    }),
  /** Sıra sende: iki notalı çan */
  myTurn: () =>
    play(() => {
      tone({ freq: E5, dur: 0.35, type: 'sine', gain: 0.22 })
      tone({ freq: C6, at: 0.14, dur: 0.5, type: 'sine', gain: 0.2 })
      tone({ freq: C6 * 2, at: 0.14, dur: 0.3, type: 'sine', gain: 0.05 })
    }),
  /** Son 10 saniye: tik (son 3 saniye daha tiz) */
  tick: (urgent: boolean) =>
    play(() => {
      tone({ freq: urgent ? 1320 : 990, dur: 0.06, type: 'square', gain: urgent ? 0.09 : 0.05 })
    }),
  /** Biri tahmin ediyor: kısa trampet gerilimi */
  drumroll: () =>
    play(() => {
      for (let i = 0; i < 14; i++) noise(i * 0.055, 0.05, 0.1 + i * 0.012, 2600)
    }),
  /** Doğru tahmin: zil gibi yükselen arpej + parıltı */
  correct: () =>
    play(() => {
      ;[C5, E5, G5, C6].forEach((f, i) => {
        tone({ freq: f, at: i * 0.09, dur: 0.45, type: 'triangle', gain: 0.18 })
        tone({ freq: f * 2, at: i * 0.09, dur: 0.25, type: 'sine', gain: 0.05 })
      })
      ;[E6, G5 * 2, C6 * 2].forEach((f, i) => tone({ freq: f, at: 0.45 + i * 0.07, dur: 0.3, type: 'sine', gain: 0.06 }))
    }),
  /** Yanlış tahmin: hüzünlü trombon "vah vah vaaah" */
  wrong: () =>
    play(() => {
      const steps = [note(-2), note(-3), note(-4)]
      steps.forEach((f, i) => tone({ freq: f, at: i * 0.32, dur: 0.3, type: 'sawtooth', gain: 0.17, attack: 0.03 }))
      tone({ freq: note(-5), at: 0.96, dur: 0.9, type: 'sawtooth', gain: 0.17, attack: 0.03, slideTo: note(-7) })
    }),
  /** Tur bitti: kısa fanfar */
  fanfare: () =>
    play(() => {
      ;[
        [C5, 0],
        [C5, 0.12],
        [C5, 0.24],
        [E5, 0.36],
        [G5, 0.6],
        [C6, 0.84],
      ].forEach(([f, at]) => tone({ freq: f, at, dur: 0.35, type: 'square', gain: 0.12 }))
    }),
}

/* ------------------------------------------------------------------ */
/* Arka plan müziği: kısık, yormayan müzik kutusu                       */
/* ------------------------------------------------------------------ */

// C - Am - F - G akorları üzerinde sakin arpej (kendi bestemiz, telifli bir melodi değil).
const PROGRESSION = [
  [note(-9), note(-5), note(-2), note(3)], // C
  [note(-12), note(-9), note(-5), note(0)], // Am
  [note(-16), note(-12), note(-9), note(-4)], // F
  [note(-14), note(-10), note(-7), note(-2)], // G
]
const PATTERN = [0, 1, 2, 3, 2, 1, 2, 3]
const STEP = 0.36 // saniye (yavaş, sakin)

let musicTimer: ReturnType<typeof setInterval> | null = null
let musicBus: GainNode | null = null
let nextTime = 0
let step = 0

export const music = {
  start() {
    const c = audio()
    if (!c || !master || musicTimer) return
    musicBus = c.createGain()
    musicBus.gain.value = 0.0001
    const lowpass = c.createBiquadFilter()
    lowpass.type = 'lowpass'
    lowpass.frequency.value = 2200
    musicBus.connect(lowpass).connect(master)
    musicBus.gain.exponentialRampToValueAtTime(0.35, c.currentTime + 2) // yumuşak açılış
    nextTime = c.currentTime + 0.1
    step = 0
    musicTimer = setInterval(() => {
      if (!musicBus || c.state !== 'running') return
      // 0.5 sn ileriye kadar notaları planla
      while (nextTime < c.currentTime + 0.5) {
        const chord = PROGRESSION[Math.floor(step / PATTERN.length) % PROGRESSION.length]
        const idx = PATTERN[step % PATTERN.length]
        const at = nextTime - c.currentTime
        tone({ freq: chord[idx] * 2, at, dur: 1.1, type: 'sine', gain: 0.05, out: musicBus })
        tone({ freq: chord[idx] * 4, at, dur: 0.4, type: 'sine', gain: 0.012, out: musicBus })
        if (step % PATTERN.length === 0) tone({ freq: chord[0], at, dur: 2.6, type: 'triangle', gain: 0.04, out: musicBus })
        nextTime += STEP
        step++
      }
    }, 120)
  },
  stop() {
    if (musicTimer) clearInterval(musicTimer)
    musicTimer = null
    const c = ctx
    const bus = musicBus
    musicBus = null
    if (c && bus) {
      bus.gain.cancelScheduledValues(c.currentTime)
      bus.gain.setValueAtTime(bus.gain.value, c.currentTime)
      bus.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.8)
      setTimeout(() => bus.disconnect(), 1000)
    }
  },
}

/** Oyun ekranındayken (ve müzik açıksa) arka plan müziğini çalar. */
export function useBackgroundMusic(active: boolean) {
  const { music: enabled } = useSoundSettings()
  useEffect(() => {
    if (!active || !enabled) return
    // Ses henüz açılmadıysa ilk dokunuşta başlat.
    const tryStart = () => {
      const c = audio()
      if (c && c.state === 'running') music.start()
    }
    tryStart()
    const onTap = () => setTimeout(tryStart, 50)
    window.addEventListener('pointerdown', onTap, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', onTap)
      music.stop()
    }
  }, [active, enabled])
}
