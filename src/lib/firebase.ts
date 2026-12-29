import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  browserLocalPersistence,
  browserSessionPersistence,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth'
import { connectDatabaseEmulator, getDatabase, type Database } from 'firebase/database'

/** `npm run dev:local`: Firebase hesabı gerekmeden, bilgisayardaki emulator'lerle çalışır. */
export const useEmulator = import.meta.env.VITE_USE_EMULATOR === 'true'

const config = useEmulator
  ? {
      // "demo-" önekli proje id'si gerçek bir Firebase projesi gerektirmez.
      apiKey: 'demo-key',
      authDomain: 'demo-guess-who.firebaseapp.com',
      databaseURL: 'https://demo-guess-who-default-rtdb.firebaseio.com',
      projectId: 'demo-guess-who',
      appId: 'demo-app',
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    }

/** Ortam değişkenleri eksikse uygulama çökmek yerine kurulum ekranı gösterir. */
export const firebaseConfigured = Boolean(config.apiKey && config.databaseURL && config.projectId)

const app: FirebaseApp | undefined = firebaseConfigured ? initializeApp(config) : undefined

function createAuth(app: FirebaseApp): Auth {
  // Emulator modunda oturum sekmeye özel (sessionStorage): her sekme ayrı bir oyuncu olur,
  // tek tarayıcıda 4 sekmeyle 4 kişilik oyun denenebilir. Prod'da kalıcı (IndexedDB).
  const auth = initializeAuth(app, {
    persistence: useEmulator ? browserSessionPersistence : [indexedDBLocalPersistence, browserLocalPersistence],
  })
  // Telefondan (aynı Wi-Fi) açıldığında emulator'e bilgisayarın IP'siyle bağlanmak için location.hostname.
  if (useEmulator) connectAuthEmulator(auth, `http://${location.hostname}:9099`, { disableWarnings: true })
  return auth
}

function createDb(app: FirebaseApp): Database {
  const db = getDatabase(app)
  if (useEmulator) connectDatabaseEmulator(db, location.hostname, 9000)
  return db
}

// App, firebaseConfigured false iken bunlara hiç dokunmaz.
export const auth = (app ? createAuth(app) : undefined) as Auth
export const db = (app ? createDb(app) : undefined) as Database
