# Admin guide: professionals and search

You need an admin account: see "Admin accounts" in the [README](../README.md). After you get the role, sign out and sign in again.

## Review a request

1. Open **Mon espace → Espace administrateur** (or go to `/admin`). Requests are listed oldest first.
2. Open every document. Each one opens in a new tab.
3. Check that:
   - the name on each document is the name on the account;
   - the document matches the specialty the person chose;
   - it is readable, complete and still valid.
4. **Approuver** or **Refuser**. A refusal needs a reason.

| Service | Documents |
|---|---|
| Soins de santé, Paramédical, Kinésithérapie, Rééducation (every type) | Diploma, and licence to practise or registration with the Ordre |
| Accompagnement, Aide personnelle | ID and references |

Do not ask for a criminal record: Tunisian law 2004-63 (article 13) forbids processing it.

## What happens next

- **Approved:** Mon espace shows "Vérifié". The person can no longer change their name or specialty.
- **Refused:** Mon espace shows your reason, and the person can upload new documents. Write the reason for them: say what to fix, and leave out private details.
- **In both cases** the documents are deleted, so check everything before you decide. The page cannot undo a decision.
- Nobody gets an email yet: the person sees the decision in Mon espace.
- Every decision is saved in the Firestore collection `auditLog`: who decided, about whom, when, the reason and the names of the documents. It is deleted if the professional deletes their account.

## Rules

- Do not download, copy or forward documents.
- You cannot decide about your own account.
- If the page says the documents were not deleted, remove the folder it names in Firebase console → Storage.
- To withdraw a verification, first remove the profile from the search (see below). Changing Firestore by hand does not remove it. Then change `professional.verificationStatus` to `rejected` in Firestore (`users/{uid}`) and add a `professional.rejectionReason`. This is not logged, so tell the team.

## Open or close the search

At the bottom of `/admin`, **Recherche publique** opens or closes the search and every profile page. It applies at once, without a deploy. It is closed at first.

Before you open it for the first time, check in Firebase console → Firestore → Indexes that every index is *Enabled*. Otherwise searches fail.

A professional appears in the search only if they are verified **and** ticked the publication box in Mon espace. They can edit their presentation, area and numbers after that without a new review.

## Handle a report

Anyone with an account can report a published profile. Reports are listed in `/admin`, oldest first.

- **Classer sans suite:** closes the report. The profile stays online.
- **Retirer le profil:** removes the profile from the search at once and closes all its reports. The professional sees your reason in Mon espace and cannot publish again. Do not say who reported them.
- **Remettre en ligne:** undoes a removal. Removed profiles are listed under the reports.

To remove a profile nobody reported, open its page, report it yourself, then remove it. Removals are saved in `auditLog`.
