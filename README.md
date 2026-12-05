# Afiya

Landing page for Afiya, a Tunisian care-services platform helping families discover healthcare and personal assistance. Bilingual: Tunisian Arabic (Darija, RTL) and French.

Runs entirely on Firebase:

| Need | Firebase product | Where |
|---|---|---|
| Web app (React 19 + Vite + Tailwind 4) | Hosting | `apps/web` → built to `apps/web/dist` |
| Backend API | Cloud Functions (2nd gen, Node 22, `europe-west1`) | `functions/` — Express app exported as `api`, served at `/api/**` |
| Database | Firestore | `firestore.rules`, `firestore.indexes.json` |
| Authentication | Firebase Auth | client: `apps/web/src/lib/auth.tsx`; server: token check in `functions/src/api.ts` |
| Files | Cloud Storage | `storage.rules` |

## Repo layout

```
apps/web/            React app
  src/lib/firebase.ts    Firebase app + Auth (emulator-aware)
  src/lib/firestore.ts   Firestore client     — import only where needed,
  src/lib/storage.ts     Storage client         keeps unused SDKs out of the bundle
  src/lib/functions.ts   Callable Functions client
  src/lib/auth.tsx       <AuthProvider> + useAuth()
  src/lib/api.ts         apiFetch() → /api/** with the user's ID token
functions/           Cloud Functions (TypeScript → functions/lib)
firebase.json        Hosting, Functions, rules and emulator config
.firebaserc          Firebase project alias
.github/workflows/   CI/CD (see below)
```

## Local development

Requires Node 22+, pnpm 10 (`corepack enable`), and Java 11+ for the Firestore/Storage emulators.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local   # emulators on by default
pnpm emulators        # builds functions, starts Auth/Functions/Firestore/Storage/Hosting emulators (UI: http://127.0.0.1:4000)
pnpm dev              # in a second terminal: Vite on http://localhost:5173, /api proxied to the Functions emulator
```

With `VITE_USE_FIREBASE_EMULATORS=true` and no project values, everything runs against the offline `demo-afiya` project. Run `pnpm --filter @afiya/functions run build:watch` to have the emulator pick up function changes live.

Other commands: `pnpm typecheck`, `pnpm build`, `pnpm deploy` (manual full deploy).

## API

| Route | Auth | Does |
|---|---|---|
| `GET /api/health` | none | `{ "status": "ok" }` |
| `GET /api/me` | `Authorization: Bearer <Firebase ID token>` | Returns the caller (incl. `admin: true/false`) and creates `users/{uid}` in Firestore on first call |
| `GET /api/admin/users` | ID token with the `admin` claim | Lists the 50 newest user profiles |

From the web app: `apiFetch('/me')` attaches the token automatically.

## Security rules (starting point)

- **Firestore:** users may read and update only `users/{uid}` (their own, and not `createdAt` or `role`); admins can read every profile; everything else is denied.
- **Storage:** `users/{uid}/**` is private to that user (images/PDF, < 10 MB), admins can read it; `public/**` is world-readable and only admins can upload (< 25 MB); everything else is denied.

Add rules alongside new collections/paths — the default is deny.

## CI/CD (GitHub Actions)

| Workflow | Trigger | Does |
|---|---|---|
| `pr-preview.yml` | every PR to `main` | install → typecheck → build → deploy Hosting to preview channel `pr-<number>` (expires in 7 days); the action comments the URL on the PR |
| `deploy-production.yml` | push to `main` (i.e. a merged PR), or manual run | install → typecheck → build → `firebase deploy --only hosting,functions,firestore,storage` |
| `manage-admin.yml` | manual run from `main` | grant or revoke the `admin` role for an email (see below) |

Preview channels only cover Hosting: a preview's `/api` calls reach the **production** functions and data. PRs from forks get checks but no preview (no access to secrets).

## Admin accounts

Admins are Firebase Auth users with the custom claim `admin: true`. It is checked by `requireAdmin` in `functions/src/api.ts` and by `isAdmin()` in the security rules; `users/{uid}.role` mirrors it for display only.

To create one: GitHub → **Actions → Manage admin account → Run workflow**, then enter the email and choose `grant` (or `revoke`).

- **New email:** the account is created without a password. If `send_password_email` is on, Firebase emails a link to set the password. This needs the `VITE_FIREBASE_API_KEY` variable and the Email/Password provider enabled.
- **Existing account** (e.g. one that already signed in with Google): it just gets the claim.
- **Revoke:** removes the claim and signs out the user's existing sessions.
- **Timing:** changes apply when the user next signs in, or when their ID token refreshes (within 1 hour).
- **Approvals:** the job runs in the `production` environment. Add required reviewers there so that every admin change needs approval.

Locally, against the emulators:

```bash
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 \
FIREBASE_PROJECT_ID=demo-afiya ADMIN_EMAIL=you@example.com node functions/scripts/set-admin.mjs
```

## One-time setup

1. **Firebase project** — create it in the [Firebase console](https://console.firebase.google.com) and upgrade to the **Blaze** plan (required for Cloud Functions).
2. **Enable products:**
   - Authentication → enable the sign-in providers you want (Email/Password and Google are wired in `useAuth()`); add your Hosting domain(s) under Authorized domains.
   - Firestore → create database (e.g. `eur3` or `europe-west1`, production mode).
   - Storage → get started (same region family).
3. **Web app config** — Project settings → Your apps → add a Web app; copy its config into `apps/web/.env.local` for local use against the real project.
4. **Project ID** — replace `your-firebase-project-id` in `.firebaserc`.
5. **Service account for CI** — Google Cloud console → IAM → Service accounts → create one with these roles:
   Firebase Admin, Cloud Functions Admin, Service Account User, Artifact Registry Administrator, API Keys Viewer.
   Create a JSON key for it.
6. **GitHub repo settings** → Secrets and variables → Actions:
   - **Secret** `FIREBASE_SERVICE_ACCOUNT`: the full JSON key.
   - **Variables** (public web config, not secrets): `FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID` (optional).
   - Optionally add protection rules to the `production` environment (Settings → Environments).
7. **First deploy** — merge to `main` (or run *Deploy to production* manually) before relying on PR previews, so the `api` function the Hosting rewrite points to exists.
