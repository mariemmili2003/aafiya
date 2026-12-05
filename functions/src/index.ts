import { initializeApp } from 'firebase-admin/app';
import { setGlobalOptions } from 'firebase-functions/v2';
import { onRequest } from 'firebase-functions/v2/https';

import { createApi } from './api.js';

initializeApp();

// Close to Tunisia. Keep in sync with VITE_FIREBASE_FUNCTIONS_REGION and the
// hosting rewrite in firebase.json.
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });

/** HTTP API, served under /api/** through the Firebase Hosting rewrite. */
export const api = onRequest(createApi());
