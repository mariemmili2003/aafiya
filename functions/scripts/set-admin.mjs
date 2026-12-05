#!/usr/bin/env node
// Grants or revokes the `admin` custom claim on a Firebase Auth user.
// Creates the user (without a password) when granting to an email that has no
// account yet, and can send them Firebase's password-setup email.
//
// Configuration comes from environment variables so values are never
// interpolated into a shell command:
//   ADMIN_EMAIL           required
//   ADMIN_ACTION          "grant" (default) or "revoke"
//   FIREBASE_PROJECT_ID   required (or GCLOUD_PROJECT)
//   SEND_PASSWORD_EMAIL   "true" to email a password-setup link (grant only)
//   FIREBASE_WEB_API_KEY  web API key, needed only to send that email
// Credentials: Application Default Credentials (GOOGLE_APPLICATION_CREDENTIALS),
// or the emulators when FIREBASE_AUTH_EMULATOR_HOST / FIRESTORE_EMULATOR_HOST are set.

import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
const action = (process.env.ADMIN_ACTION ?? 'grant').trim();
const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT;
const sendPasswordEmail = process.env.SEND_PASSWORD_EMAIL === 'true';
const apiKey = process.env.FIREBASE_WEB_API_KEY;

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('ADMIN_EMAIL is missing or not a valid email address.');
if (!['grant', 'revoke'].includes(action)) fail('ADMIN_ACTION must be "grant" or "revoke".');
if (!projectId) fail('FIREBASE_PROJECT_ID is not set.');

initializeApp({ projectId });
const auth = getAuth();
const userRef = uid => getFirestore().collection('users').doc(uid);

async function findUser() {
  try {
    return await auth.getUserByEmail(email);
  } catch (error) {
    if (error?.code === 'auth/user-not-found') return null;
    throw error;
  }
}

async function sendPasswordSetupEmail() {
  if (!apiKey) {
    console.log('No FIREBASE_WEB_API_KEY set, so no email was sent. The user can set a password with "Forgot password".');
    return;
  }
  // Same endpoint the client SDK's sendPasswordResetEmail() uses; Firebase sends the email.
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST
    ? `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com`
    : 'https://identitytoolkit.googleapis.com';
  const response = await fetch(`${host}/v1/accounts:sendOobCode?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requestType: 'PASSWORD_RESET', email }),
  });
  if (!response.ok) fail(`Could not send password-setup email (${response.status}): ${await response.text()}`);
  console.log('Password-setup email sent.');
}

async function grant() {
  let user = await findUser();
  const created = !user;
  if (!user) user = await auth.createUser({ email, emailVerified: false });

  await auth.setCustomUserClaims(user.uid, { ...(user.customClaims ?? {}), admin: true });

  const ref = userRef(user.uid);
  const snapshot = await ref.get();
  await ref.set({
    email,
    role: 'admin',
    updatedAt: FieldValue.serverTimestamp(),
    ...(snapshot.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
  }, { merge: true });

  console.log(`${created ? 'Created' : 'Found existing'} user ${user.uid} and granted admin.`);
  if (sendPasswordEmail) await sendPasswordSetupEmail();
  return { uid: user.uid, created };
}

async function revoke() {
  const user = await findUser();
  if (!user) fail('No user with that email exists.');

  const { admin: _removed, ...claims } = user.customClaims ?? {};
  await auth.setCustomUserClaims(user.uid, claims);
  // Forces existing sessions to re-authenticate so the old token stops working.
  await auth.revokeRefreshTokens(user.uid);
  await userRef(user.uid).set({ role: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });

  console.log(`Revoked admin from user ${user.uid} and signed out their sessions.`);
  return { uid: user.uid, created: false };
}

const result = await (action === 'grant' ? grant() : revoke());

if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFileSync } = await import('node:fs');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, [
    `### Admin ${action === 'grant' ? 'granted' : 'revoked'}`,
    '',
    `- Project: \`${projectId}\``,
    `- User: \`${result.uid}\`${result.created ? ' (new account)' : ''}`,
    '- The change applies the next time the user signs in or their ID token refreshes (within 1 hour).',
    '',
  ].join('\n'));
}
