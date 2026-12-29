import type { Card } from '../data/deck'

interface CardFaceProps {
  card: Card
  className?: string
  emojiClass?: string
  nameClass?: string
  /** İsimsiz, sadece emoji (alına yapışık küçük kart gibi). */
  compact?: boolean
}

/** Kâğıt kart: krem zemin, üstte kategori renginde şerit, ortada emoji, altta büyük harfli isim. */
export function CardFace({ card, className = '', emojiClass = '', nameClass = '', compact = false }: CardFaceProps) {
  // Uzun tek kelimeler (MANDALİNA, HAMAMBÖCEĞİ) bölünmesin: en uzun kelimeye göre yazıyı küçült.
  const longest = Math.max(...card.name.split(' ').map((w) => w.length))
  const fit = Math.min(1, 7.5 / longest)
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[0.9dvh] border border-black/15 text-amber-950 shadow-[0_0.5dvh_0.9dvh_rgb(0_0_0/0.35)] ${className}`}
      style={{ background: `linear-gradient(180deg, ${card.bg} 0 12%, #fffaf0 12% 100%)` }}
    >
      <span className={`mt-[6%] leading-none ${emojiClass}`} aria-hidden>
        {card.emoji}
      </span>
      {!compact && (
        <span
          className={`mt-[0.6dvh] line-clamp-2 max-w-full px-[5%] pt-[0.2em] text-center leading-[1.18] font-extrabold tracking-tight uppercase ${nameClass}`}
        >
          <span style={{ fontSize: `${fit}em` }}>{card.name}</span>
        </span>
      )}
    </div>
  )
}

/** Kart arkası: kırmızı zemin, altın çerçeve ve soru işareti. */
export function CardBack({ className = '', label }: { className?: string; label?: string }) {
  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center rounded-[0.9dvh] border-2 border-amber-300/80 bg-[radial-gradient(circle_at_50%_40%,#ef4444,#991b1b_70%)] shadow-[0_0.5dvh_0.9dvh_rgb(0_0_0/0.35)] ${className}`}
    >
      <span className="text-[length:min(9dvh,5vw)] leading-none font-black text-amber-200 drop-shadow">?</span>
      {label && <span className="text-[length:clamp(9px,2.6dvh,13px)] font-bold text-amber-50/90">{label}</span>}
    </div>
  )
}
