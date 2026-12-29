# Guess Who Party 🎄

A real-time **"Who am I?"** party game for 2–4 friends, played on phones in landscape mode.
Everyone sees the other players' cards stuck on their foreheads, but never their own. Ask yes/no
questions, knock down the cards you are *not*, and guess yourself before everyone else.

The in-game language is Turkish (*Kimim Ben?*), built for a New Year's Eve game night.

![Game screen](docs/screenshot.webp)

## Features

- **Rooms with 4-letter codes** and share links, no sign-up (anonymous Firebase Auth)
- **Card rack**: three tiered shelves; tap a card to knock it down, tap again to stand it back up.
  Each player's rack is shuffled differently, so nobody can read another player's eliminations
- **The table**: opponents' forehead cards, their racks seen from afar (how many cards are still
  standing), a "who is asking" banner and a bouncing turn indicator
- **Turn timer** (off / 30 s – 2 min, set in the lobby); turns pass automatically when time runs out,
  measured against server time so every phone agrees
- **Scoring**: first correct guess scores the most (4-3-2-1 with four players), a wrong guess scores 0.
  Anyone who has guessed sits out the rest of the round; scores add up across rounds
- **21 categories** with 565 emoji cards (animals, sports, movies, food, places, numbers…),
  previewable before the game, playable alone or mixed
- **Reconnect & seat reclaim**: refreshing, locking the phone or reopening the browser drops the player
  right back into their seat. If someone switches phones or opens the link in another browser, they can
  take over their offline seat and keep their card, score, turn and knocked-down cards
- Phone-first details: forced landscape with a rotate hint, safe-area insets, wake lock,
  no double-tap zoom or pull-to-refresh, haptic feedback on Android
- Optional photo avatars loaded from the database (kept out of the repository, see below)

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · Firebase Realtime Database + Anonymous Auth · Vercel

All game state lives in one Realtime Database node per room; every move is a transaction, so
simultaneous taps from different phones can never double-advance a turn.

```
src/
├── data/deck.ts           # categories and cards
├── lib/roomService.ts     # create/join room, deal, turns, guesses, scoring (transactions)
├── lib/hooks.ts           # auth, room/presence subscriptions, personal board, wake lock
├── lib/clock.ts           # server-time based turn timer
└── components/            # Lobby, GameScreen, card rack, seats, modals
```

## Run locally (no Firebase account needed)

Requires Node 20+ and Java 21+ for the Firebase emulators.

```bash
npm install
npm run dev:local
```

- App: http://localhost:5173. In emulator mode every browser tab is a separate player,
  so four tabs make a four-player game. Phones on the same Wi-Fi can use the network URL Vite prints.
- Emulator UI (live database view): http://localhost:4000

## Deploy

1. **Firebase**: create a project, then:
   - Realtime Database: create it and paste the rules from [`database.rules.json`](database.rules.json)
   - Authentication: enable the **Anonymous** sign-in provider
   - Project settings: register a Web app and copy its config
2. **Vercel**: import the repository (the Vite preset is detected automatically) and add these
   environment variables: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
   `VITE_FIREBASE_DATABASE_URL`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`
3. **Custom domain** (optional): add it in Vercel → Domains, point a `CNAME` record to
   `cname.vercel-dns.com` (with Cloudflare, use *DNS only*), and add the domain to
   Firebase Authentication → Settings → Authorized domains.

## Photo avatars (optional)

Personal photos never go into git. They live under `private/` (ignored) and are uploaded to the
database, where only signed-in players can read them.

1. Generate cartoon-style avatars from photos (crop boxes in a `crops.json` next to the photos):
   ```bash
   python3 -m venv .venv-avatars && .venv-avatars/bin/pip install opencv-python-headless pillow numpy
   .venv-avatars/bin/python scripts/make-avatars.py <photos-dir> private/avatars
   ```
2. Add display names to `private/avatars/labels.json`: `{ "alex": "Alex" }`
3. `npm run avatars:seed` uploads them to the local emulator. `npm run avatars:build` writes
   `private/avatars-import.json` for production: in the Firebase console, select the `assets` node
   and use **Import JSON** there (not at the root, which would replace all data).

## License

[MIT](LICENSE)
