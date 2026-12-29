#!/usr/bin/env node
/**
 * Fotoğraflı avatarları veritabanına hazırlar. Fotoğraflar repoya girmez (private/ gitignore'da).
 *
 *   private/avatars/<key>.webp   → avatar resmi (önerilen: 320x320 WebP, ~10-25 KB)
 *   private/avatars/labels.json  → { "<key>": "Görünen ad", ... }
 *
 * Komutlar:
 *   node scripts/avatars.mjs build   → private/avatars-import.json üretir.
 *       Firebase Console → Realtime Database → "assets" düğümünü seç (yoksa oluştur) → ⋮ → "Import JSON".
 *       DİKKAT: Kökte (/) değil, "assets" düğümünde içe aktar; kökte aktarmak tüm veriyi siler.
 *   node scripts/avatars.mjs seed    → Yerel emulator'e (npm run dev:local açıkken) doğrudan yükler.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'

const DIR = 'private/avatars'
const EMULATOR_URL = 'http://127.0.0.1:9000/assets.json?ns=demo-guess-who-default-rtdb'

async function buildAssets() {
  const labels = JSON.parse(await readFile(join(DIR, 'labels.json'), 'utf8'))
  const avatars = {}
  for (const [key, label] of Object.entries(labels)) {
    if (!/^[a-z0-9_-]+$/.test(key)) throw new Error(`Geçersiz anahtar "${key}" (küçük harf, rakam, - ve _ kullan)`)
    const file = join(DIR, `${key}.webp`)
    const bytes = await readFile(file)
    if (bytes.length > 60_000) console.warn(`⚠️  ${file} ${Math.round(bytes.length / 1024)} KB: 320px WebP'e küçültmen önerilir`)
    const mime = extname(file) === '.webp' ? 'image/webp' : 'image/png'
    avatars[key] = { label, image: `data:${mime};base64,${bytes.toString('base64')}` }
  }
  return { avatars }
}

const command = process.argv[2]
const assets = await buildAssets()

if (command === 'build') {
  const out = 'private/avatars-import.json'
  await writeFile(out, JSON.stringify(assets))
  console.log(`✓ ${out} hazır (${Object.keys(assets.avatars).length} avatar). Firebase Console'da "assets" düğümüne içe aktar.`)
} else if (command === 'seed') {
  const res = await fetch(EMULATOR_URL, {
    method: 'PUT',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json', Connection: 'close' },
    body: JSON.stringify(assets),
  })
  if (!res.ok) throw new Error(`Emulator yanıtı ${res.status}: ${await res.text()}`)
  console.log(`✓ Emulator'e ${Object.keys(assets.avatars).length} avatar yüklendi.`)
  process.exit(0) // emulator bağlantısı açık kalıp süreci bekletmesin
} else {
  console.log('Kullanım: node scripts/avatars.mjs build | seed')
  process.exit(1)
}
