import { useState } from 'react'
import { getAvatar, type AvatarOption } from '../data/deck'
import { isPhotoAvatar, usePhotoAvatars } from '../lib/photoAvatars'
import type { Player } from '../lib/types'

interface AvatarProps {
  player: Pick<Player, 'avatar' | 'color'>
  className?: string
  offline?: boolean
  /** Çevrimiçi noktasını göster (avatar seçicide kapalı). */
  showStatus?: boolean
}

/** Noel Baba şapkası: fotoğraflı avatarların başına eğik oturur. */
export function SantaHat({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 80" className={className} aria-hidden>
      <path d="M14 58 C 26 20, 58 4, 80 18 C 70 26, 64 40, 66 56 Z" fill="#dc2626" />
      <path d="M24 50 C 36 24, 58 12, 74 20 C 66 22, 56 30, 50 44 Z" fill="#ef4444" opacity="0.7" />
      <circle cx="82" cy="18" r="9" fill="#fff" />
      <rect x="6" y="52" width="68" height="16" rx="8" fill="#fff" />
    </svg>
  )
}

/** Avatarın yüzü: fotoğraf varsa fotoğraf (yüklenemezse emoji), yoksa emoji. */
export function AvatarFace({ option }: { option: AvatarOption }) {
  const [failed, setFailed] = useState(false)
  if (option.image && !failed) {
    return (
      <img
        src={option.image}
        alt={option.label}
        draggable={false}
        onError={() => setFailed(true)}
        className="absolute inset-0 h-full w-full rounded-full object-cover"
      />
    )
  }
  return (
    <span className="leading-none" aria-hidden>
      {option.emoji}
    </span>
  )
}

export function Avatar({ player, className = '', offline = false, showStatus = true }: AvatarProps) {
  const photos = usePhotoAvatars()
  const fromDb = photos.find((p) => p.id === player.avatar)
  // Fotoğraf henüz yüklenmediyse (ya da silindiyse) nötr bir yüz göster.
  const option: AvatarOption = fromDb
    ? { id: fromDb.id, label: fromDb.label, image: fromDb.image, emoji: '🙂' }
    : isPhotoAvatar(player.avatar)
      ? { id: player.avatar, label: '', emoji: '🙂' }
      : getAvatar(player.avatar)
  const photo = Boolean(option.image)
  return (
    <div
      className={`relative grid aspect-square shrink-0 place-items-center rounded-full ${
        photo ? 'ring-[3px]' : 'ring-2 ring-white/70'
      } ${className}`}
      // Fotoğraflı avatarda çerçeve oyuncunun rengi: masada kimin kim olduğu renkten de anlaşılır.
      style={photo ? { background: player.color, ['--tw-ring-color' as string]: player.color } : { background: player.color }}
    >
      <AvatarFace option={option} />
      {photo && <SantaHat className="pointer-events-none absolute -top-[30%] -right-[14%] w-[70%] -scale-x-100 rotate-[18deg] drop-shadow" />}
      {showStatus && (
        <span
          className={`absolute right-0 bottom-0 size-[28%] rounded-full ring-2 ring-slate-900 ${offline ? 'bg-slate-500' : 'bg-emerald-400'}`}
          title={offline ? 'Çevrimdışı' : 'Çevrimiçi'}
        />
      )}
    </div>
  )
}
