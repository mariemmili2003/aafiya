# Afiya

Afiya, a Tunisian care-services platform helping families discover healthcare and personal assistance. Bilingual: Tunisian Arabic (Darija, RTL) and French.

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

Other commands: `pnpm typecheck`, `pnpm build`, `pnpm test` (see below), `pnpm deploy` (manual full deploy).

## Tests

```bash
pnpm test
```

Starts the Auth, Firestore and Storage emulators on the offline `demo-afiya` project, runs the tests in `functions/test/`, then stops them. Needs Java. The tests refuse to run against anything but a `demo-*` emulator project.

- `functions/test/api.test.ts`: every API route, including rejected tokens of deleted, disabled or revoked accounts.
- `functions/test/verification.test.ts`: professional profiles, document submission and admin decisions.
- `functions/test/search.test.ts`: publication consent, search, profile pages, reports and the search setting.
- `functions/test/contact-requests.test.ts`: contact requests, emails (no real email is sent) and rate limits.
- `functions/test/payments.test.ts`: subscription, Flouci webhook and expiry (no real call to Flouci).
- `functions/test/rules.test.ts`: Firestore security rules.
- `functions/test/storage-rules.test.ts`: Storage rules for verification documents.

They also run on every pull request and before every production deploy.

## Sign-in

Email/password and Google (`useAuth()` in `apps/web/src/lib/auth.tsx`). Everyone chooses **patient** or **professional** once: in the sign-up form, or, after a first Google sign-in, in a short "complete your account" step. The choice is saved by `POST /api/profile`; professionals start as `pending` verification.

Email sign-ups get a verification email from Firebase; Mon espace shows a banner with a resend button until the address is confirmed.

## API

| Route | Auth | Does |
|---|---|---|
| `GET /api/health` | none | `{ "status": "ok" }` |
| `GET /api/me` | `Authorization: Bearer <Firebase ID token>` | Returns the caller (incl. `admin`, `emailVerified` and `searchEnabled`, all `true/false`) and creates `users/{uid}` in Firestore on first call |
| `PATCH /api/me` | ID token | Edits `displayName` and/or `governorate` (must be in the catalog; professionals cannot clear it) |
| `DELETE /api/me` | ID token from a sign-in in the last 5 minutes | Deletes the caller's files, public listing, reports, contact requests, emails, `users/{uid}` and Auth user. Cannot be undone |
| `POST /api/profile` | ID token | Saves `accountType` (`patient` or `professional`, cannot be changed later), `displayName`, `governorate`; professionals also send `specialty` (0-5) and `subSpecialty` and start as `verificationStatus: pending` |
| `PUT /api/professional/profile` | ID token of a professional | Saves `bio`, `languages`, `area` and optional public `phone` and `whatsapp` (Tunisian numbers) |
| `GET /api/professional/verification` | ID token of a professional | Status, refusal reason and uploaded documents |
| `DELETE /api/professional/verification/documents/:name` | ID token of a professional | Removes a document that was not submitted yet |
| `POST /api/professional/verification/submit` | ID token of a professional | Checks that every required document is there and is a real PDF, JPEG or PNG, then locks the request for review |
| `GET /api/admin/verifications` | ID token with the `admin` claim | Requests waiting for a decision |
| `GET /api/admin/verifications/:uid/documents/:name` | ID token with the `admin` claim | One submitted document |
| `POST /api/admin/verifications/:uid` | ID token with the `admin` claim | `decision`: `approve` or `reject` (with a `reason`). Logs it in `auditLog` and deletes the documents |
| `GET /api/providers?service=&reeducation=&governorate=&cursor=` | none | Search, 12 per page. `service` (0-5) is required; send back `cursor` for the next page. No phone numbers. `enabled: false` while the search is off |
| `GET /api/providers/:uid` | none | One published profile, or `404` |
| `PUT /api/professional/listing` | ID token of a professional | `consent`: `true` to be listed once verified, `false` to be removed at once |
| `POST /api/reports` | ID token | Reports a published profile: `providerId`, `reason`, optional `details`. One open report per person and profile, 5 a day |
| `POST /api/requests` | ID token of a patient with a confirmed email | Asks a listed professional to call back: `providerId`, `phone` (Tunisian number), optional `message`. One pending request per professional |
| `GET /api/requests` | ID token | The 100 newest requests: sent ones for a patient, received ones for a professional |
| `PATCH /api/requests/:id` | ID token of the professional who received it | `status`: `accepted` or `declined`, once. Declining erases the number and the message |
| `DELETE /api/requests/:id` | ID token of the patient who sent it | Deletes it for both sides |
| `GET /api/admin/reports` | ID token with the `admin` claim | Open reports and unpublished profiles |
| `POST /api/admin/reports/:id/dismiss` | ID token with the `admin` claim | Closes a report without changing the profile |
| `POST /api/admin/providers/:uid` | ID token with the `admin` claim | `action`: `unpublish` (with a `reason`) or `republish`. Logs it in `auditLog` |
| `GET`, `PUT /api/admin/settings` | ID token with the `admin` claim | Reads or changes `search` (`true/false`) |
| `GET /api/professional/payments` | ID token | Prices, end of the subscription and past payments. Checks unfinished ones with Flouci |
| `POST /api/professional/payments` | ID token of a verified professional | `plan`: `month` or `year`. Answers the Flouci `link` to pay at |
| `POST /api/payments/webhook` | Flouci signature | Tells the API to check a payment |
| `GET`, `PUT /api/admin/payments` | ID token with the `admin` claim | Reads or changes `required` (`true/false`), `monthPrice` and `yearPrice` (millimes) |
| `GET /api/admin/users` | ID token with the `admin` claim | Lists the 50 newest user profiles |

`POST /api/requests`, `POST /api/reports` and `POST /api/professional/payments` each answer `429 too_many_requests` after 10 calls a day per account or 50 an hour per IP address (`functions/src/limits.ts`).

From the web app: `apiFetch('/me')` attaches the token automatically. Tokens are checked for revocation, so deleted, disabled or signed-out-everywhere accounts get `401` at once.

## Verification of professionals

`professional.verificationStatus` goes `pending` → `submitted` → `verified` or `rejected` (then `submitted` again). Name and specialty are locked while `submitted` and once `verified`. The documents each service needs are in `requiredDocuments`, in both `functions/src/catalog.ts` and `apps/web/src/lib/catalog.ts` (a test checks they match). How to review requests: [docs/admin-guide.md](docs/admin-guide.md).

## Search

- **Listing:** `providers/{uid}` holds a copy of a professional's public fields. It exists only while they are verified, agreed to be listed, were not unpublished by an admin and, when the subscription is on, have paid (`functions/src/listing.ts`). Any new code that changes `users/{uid}` for a professional must call `syncListing`.
- **On/off:** the search and the `/pro/:id` pages are **off until an admin turns them on** in `/admin`. The setting is `settings/public.search` in Firestore and applies at once.
- **Indexes:** the search needs the indexes in `firestore.indexes.json`. A deploy creates them, which can take a few minutes. Wait until they are all *Enabled* in Firebase console → Firestore → Indexes before turning the search on. The emulator works without them, so a missing index only shows in production.
- **Search engines:** `/pro/` is disallowed in `robots.txt` and marked `noindex` (in the page and in `firebase.json`). Change all three to allow indexing.

## Contact requests

`contactRequests/{id}` links a patient and a professional (`functions/src/contact-requests.ts`): `pending`, then `accepted` or `declined`. Requests need the search to be on and the professional to be listed. A professional who is removed by an admin loses access to the requests they received. The two lists need the `contactRequests` indexes in `firestore.indexes.json`.

## Emails

The API adds a document to `mail` when a request arrives or is answered. The `sendMail` function sends it over SMTP, up to 3 times, and writes `delivery.state` (`SUCCESS` or `ERROR`) and `delivery.error` on it. Emails are in both languages and never contain names, services, numbers, messages or the answer. They only go to confirmed addresses. A TTL policy deletes them after 30 days.

**Emails are off until the `EMAIL_FROM` GitHub variable exists.** Until then nothing is queued and `sendMail` is not deployed. To turn them on, in this order:

1. Firebase console → Extensions: check that *Trigger Email from Firestore* is uninstalled. It listens to the same `mail` collection, so people could get every email twice.
2. Store the SMTP address, for example `smtps://user%40gmail.com:app-password@smtp.gmail.com:465` (write `@` as `%40` in the user name):
   `pnpm exec firebase functions:secrets:set SMTP_URI --project afiya-bcf77`
3. Google Cloud console → IAM: give the CI service account the roles *Secret Manager Admin* and *Project IAM Admin*. The first deploy of an event function sets permissions on the project. *Project IAM Admin* is powerful: remove it once that deploy has passed.
4. GitHub → Settings → Secrets and variables → Actions → **Variables**: add `EMAIL_FROM`, for example `Afiya <address@example.com>`. With Gmail it must be the account's own address.
5. Run *Deploy to production*. If it fails with an Eventarc permission error, wait a few minutes and run it again: Google can take time to set up Eventarc on first use.
6. Send a test request, and check `delivery.state` in the `mail` collection.
7. Name the email provider in the privacy policy (`apps/web/src/components/privacy-policy.tsx`).

To try it locally, put `EMAIL_FROM=…` in `functions/.env.local` and `SMTP_URI=…` in `functions/.secret.local` (both ignored by git).

## Payments

Professionals pay a subscription (one month or one year) to appear in the search. Families never pay. `functions/src/payments.ts` uses [Flouci](https://docs.flouci.com): the professional pays on Flouci's page, by card or Flouci wallet, so no card number reaches Afiya.

- **Proof of payment:** only Flouci's *Verify Payment* answer counts, with the right amount and reference. It is asked after a signed webhook, and again when the professional opens Mon espace.
- **Data:** `payments/{id}` (`created`, then `paid` or `failed`), `users/{uid}.professional.paidUntil`, and the prices and switch in `settings/payments`. Amounts are in millimes (1 DT = 1000).
- **End of a subscription:** no automatic renewal and no scheduled job. Each public read first removes the listings that ran out (`expireSubscriptions`).
- **Refunds:** done by hand in the Flouci dashboard. They do not shorten the subscription.
- **Deleted accounts:** the payment stays for accounting, without the account id.

**Payments are off until the `FLOUCI_PUBLIC_KEY` GitHub variable exists and an admin turns the subscription on.** To turn them on, in this order:

1. Open a [Flouci business account](https://docs.flouci.com/getting-started/create-an-account). It asks for the RNE extract, the patente, the manager's CIN and a Tunisian bank account.
2. Store the **private** key of the app (*TEST APP* first) as a secret. Never put it in GitHub or in the code:
   `pnpm exec firebase functions:secrets:set FLOUCI_PRIVATE_KEY --project afiya-bcf77`
3. Google Cloud console → IAM: the CI service account needs the role *Secret Manager Admin* (same as for emails).
4. GitHub → Settings → Secrets and variables → Actions → **Variables**: add `FLOUCI_PUBLIC_KEY`. Run *Deploy to production*.
5. In `/admin`, set the prices and turn the subscription on. Pay once with a [test card](https://docs.flouci.com/essentials/testing) that works and once with one that fails. With the test keys, no real money moves, so do this before real professionals use the site.
6. Once Flouci approves the account, repeat steps 2 and 4 with the production keys and make one small real payment.
7. Ask a lawyer to check the terms, the privacy policy and the rules on paid listings for each profession, and an accountant how to invoice.

To try it locally, put `FLOUCI_PUBLIC_KEY=…` in `functions/.env.local` and `FLOUCI_PRIVATE_KEY=…` in `functions/.secret.local` (both ignored by git). Flouci cannot reach your computer, so the payment is confirmed when Mon espace is opened again. `FLOUCI_API_URL` replaces Flouci's address, for a fake service.

## Security rules (starting point)

- **Firestore:** users may read only their own `users/{uid}`; admins can read every profile. Anyone can read a `providers/{uid}` whose `published` is `true`. Only its patient and its professional can read a `contactRequests/{id}`. Nobody writes from the browser: all writes go through the API. Everything else is denied.
- **Storage:** `users/{uid}/**` is private to that user (images/PDF, < 10 MB), admins can read it; `verification/{uid}/{kind}-{1..3}` holds verification documents (PDF, JPEG or PNG, < 10 MB): the owner can add but not replace or delete, only the owner and admins can read; `public/**` is world-readable and only admins can upload (< 25 MB); everything else is denied.

Add rules alongside new collections/paths — the default is deny.

## CI/CD (GitHub Actions)

| Workflow | Trigger | Does |
|---|---|---|
| `pr-preview.yml` | every PR to `main` | install → typecheck → build → test → deploy Hosting to preview channel `pr-<number>` (expires in 7 days); the action comments the URL on the PR |
| `deploy-production.yml` | push to `main` (i.e. a merged PR), or manual run | install → typecheck → build → test → `firebase deploy --only hosting,functions,firestore,storage` |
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
   - Authentication → enable Email/Password and Google; add your Hosting domain(s) under Authorized domains. Google sign-in only works on listed domains, so PR preview addresses must be added there too to test it.
   - Firestore → create database (e.g. `eur3` or `europe-west1`, production mode).
   - Storage → get started (same region family).
3. **Web app config** — Project settings → Your apps → add a Web app; copy its config into `apps/web/.env.local` for local use against the real project.
4. **Project ID** — set it in `.firebaserc` (currently `afiya-bcf77`).
5. **Service account for CI** — Google Cloud console → IAM → Service accounts → create one with these roles:
   Firebase Admin, Cloud Functions Admin, Service Account User, Artifact Registry Administrator, API Keys Viewer.
   Create a JSON key for it.
6. **GitHub repo settings** → Secrets and variables → Actions:
   - **Secret** `FIREBASE_SERVICE_ACCOUNT`: the full JSON key.
   - **Variables** (public web config, not secrets): `FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID` (optional).
   - Optionally add protection rules to the `production` environment (Settings → Environments).
7. **First deploy** — merge to `main` (or run *Deploy to production* manually) before relying on PR previews, so the `api` function the Hosting rewrite points to exists.
