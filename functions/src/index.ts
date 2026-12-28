import { initializeApp } from 'firebase-admin/app';
import { setGlobalOptions } from 'firebase-functions/v2';
import { onRequest } from 'firebase-functions/v2/https';

import { createApi } from './api.js';
import { createSendMail, emailFrom } from './mail.js';

initializeApp();

// Close to Tunisia. Keep in sync with VITE_FIREBASE_FUNCTIONS_REGION and the
// hosting rewrite in firebase.json.
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });

/** HTTP API, served under /api/** through the Firebase Hosting rewrite. */
export const api = onRequest(createApi());

const from = emailFrom();
/** Sends the emails queued in `mail`. Not deployed while EMAIL_FROM is empty. */
export const sendMail = from ? createSendMail(from) : undefined;
