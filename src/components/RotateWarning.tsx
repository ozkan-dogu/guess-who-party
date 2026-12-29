type LockableOrientation = ScreenOrientation & { lock?: (orientation: 'landscape') => Promise<void> }

async function goFullscreenLandscape() {
  try {
    await document.documentElement.requestFullscreen()
    await (screen.orientation as LockableOrientation).lock?.('landscape')
  } catch {
    /* iOS Safari desteklemez; kullanıcı telefonu elle çevirir. */
  }
}

/** Oyun ekranında telefon dikey tutulursa tüm ekranı kaplar (sadece CSS media query ile). */
export function RotateWarning() {
  const canFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled

  return (
    <div className="safe-area fixed inset-0 z-[60] hidden flex-col items-center justify-center gap-5 bg-slate-950/95 p-8 text-center backdrop-blur phone-portrait:flex">
      <div className="text-7xl motion-safe:animate-rotate-phone">📱</div>
      <h2 className="text-2xl font-black">Telefonu yatay çevir</h2>
      <p className="max-w-xs text-slate-300">
        Kimim Ben? yatay ekranda oynanır. Ekran döndürme kilidi açıksa kontrol merkezinden kapat.
      </p>
      {canFullscreen && (
        <button
          type="button"
          onClick={goFullscreenLandscape}
          className="rounded-full bg-amber-300 px-6 py-3 font-bold text-slate-900 active:scale-95"
        >
          Tam ekran + yatay kilitle
        </button>
      )}
    </div>
  )
}
