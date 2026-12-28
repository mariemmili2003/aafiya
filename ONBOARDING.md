# Afiya: handoff for the team

Read this first. It says where the project stands, how to run it, and what to do next. Technical details are in [README.md](README.md).

## What Afiya is

A bilingual website (Tunisian Arabic / Darija, right-to-left, by default; French second) that helps Tunisian families find health and care services: health care, paramedical, physiotherapy, rééducation, accompaniment and home help.

Rules we keep everywhere:
- **Honest:** never show fake or unverified professionals. If nothing exists yet, say so.
- **Both languages:** every piece of text in Arabic and French, and checked in RTL.
- **Health data is sensitive:** minimum data, everything stored in the EU, nothing medical in emails.

## Links

| What | Where |
|---|---|
| Code | https://github.com/mariemmili2003/aafiya (branch `firebase-migration`) |
| Open pull request (not merged yet) | https://github.com/mariemmili2003/aafiya/pull/1 |
| Roadmap: milestones Phase 1 → 5 | https://github.com/mariemmili2003/aafiya/milestones |
| All work items | https://github.com/mariemmili2003/aafiya/issues |
| Automatic checks and tests | https://github.com/mariemmili2003/aafiya/actions |
| Preview site (expires 7 days after the last push) | https://afiya-bcf77--pr-1-2gtal7au.web.app |
| Firebase project | `afiya-bcf77` (ask Mariem for access) |

## Where we are (19 Dec 2026)

**Done**
- Landing page: what Afiya is, services, how it works, free family notebook, professionals section, FAQ, emergency numbers.
- Accounts: patient or professional, by email/password or Google. Professionals start as "pending verification". Personal space at `/espace`.
- **Phase 1 (issues #2–#7), committed in PR #1:**
  - 33 automated tests (API and database rules), run on every pull request;
  - fixed a bug where deleted accounts kept working for up to an hour;
  - the browser can no longer write to the database directly; all writes go through the API;
  - "Continue with Google", with a step to choose patient or professional;
  - README updated.
- **Firebase setup:**
  - Blaze plan;
  - Email/Password and Google sign-in on;
  - Firestore in `eur3` (EU) and Storage in the `EU` multi-region, both with the repo's rules;
  - functions region `europe-west1`.
- **Emails:** the *Trigger Email from Firestore* extension is installed and tested. Adding a document to the `mail` collection sends an email through Gmail:

  ```
  { to: "someone@example.com", message: { subject: "…", text: "…" } }
  ```

**Not done yet**
- PR #1 is **not merged**, so the API is not live yet. Until it is, sign-up on the preview site does not fully work.
- Payment: professionals pay a subscription to be listed, through Flouci. Built, but switched off: see "Payments" in the [README](README.md).
- Everything in milestones Phase 2 → 5 and "Later".

## Next steps, in order

1. **Phase 2 — Account basics** (issues #8–#13):
   - #8 edit profile;
   - #9 delete my account;
   - #10 email verification;
   - #11 contact email;
   - #12 Terms of Use;
   - #13 privacy policy (it must say: data hosted in the **European Union**).
2. **Phase 3 — Professional verification** (#14–#17).
3. **Phase 4 — Real search** (#18–#22).
4. **Phase 5 — Contact requests** (#23–#26). Emails for requests (#25) reuse the `mail` collection, sent by our own function: see "Emails" in the [README](README.md) to turn them on.

Each issue has a "Done when" checklist. Issues labelled `decision-needed` (#11, #14, #25) wait for a team decision.

## Run it on your computer

You need Node 22+, Java (for the Firestore emulator) and pnpm (`corepack enable`).

```bash
git clone https://github.com/mariemmili2003/aafiya.git
cd aafiya
git checkout firebase-migration
pnpm install
pnpm test          # 33 tests on local emulators, no real data
pnpm emulators     # terminal 1: local Firebase (UI on http://127.0.0.1:4000)
VITE_USE_FIREBASE_EMULATORS=true VITE_FIREBASE_PROJECT_ID=demo-afiya pnpm dev   # terminal 2: http://localhost:5173
```

## How we work

- **One issue = one branch = one pull request.** Branch from `firebase-migration` (or from `main` once PR #1 is merged), and write `Closes #N` in the PR description.
- A PR must pass the checks: typecheck, build, tests. Add tests for new API routes and rules.
- Merging into `main` **deploys to production** automatically (site, functions, database and storage rules). Get a review first.

## Be careful

- **Never run `pnpm deploy` or a plain `firebase deploy`.** It would offer to delete the email extension, which was installed from the console and isn't listed in the repo. Merging to `main` is the safe way to deploy.
- **Previews use real data:** a preview site calls the production API and database. Test with fake accounts.
- **Google sign-in only works on authorized domains:** add each new preview address in Firebase → Authentication → Settings → Authorized domains.
- **No secrets in the code:**
  - the Gmail app password lives only inside the extension;
  - the CI key is the `FIREBASE_SERVICE_ACCOUNT` GitHub secret;
  - `apps/web/.env.local` is not committed.
- **Firebase Extensions shut down on 31 March 2027.** Before then, replace the email extension with our own function (plan in issue #25).
