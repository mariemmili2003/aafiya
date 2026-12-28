import { type FirebaseOptions, getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';

const env = import.meta.env;

export const useEmulators = env.VITE_USE_FIREBASE_EMULATORS === 'true';
export const functionsRegion = env.VITE_FIREBASE_FUNCTIONS_REGION || 'europe-west1';

// The web config is public by design: access is enforced by Firebase Auth,
// Security Rules (firestore.rules, storage.rules) and the Functions themselves.
const firebaseConfig: FirebaseOptions = {
  apiKey: env.VITE_FIREBASE_API_KEY || (useEmulators ? 'demo-api-key' : undefined),
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID || (useEmulators ? 'demo-afiya' : undefined),
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || (useEmulators ? 'demo-afiya.appspot.com' : undefined),
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Firestore, Storage and callable Functions live in their own modules
// (firestore.ts, storage.ts, functions.ts) so they only end up in the bundle
// once something imports them. Emulator ports match firebase.json.
export const auth = getAuth(app);
if (useEmulators) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
