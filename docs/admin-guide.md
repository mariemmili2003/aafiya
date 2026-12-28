# Admin guide: professionals, search and requests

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
- Nobody gets an email about the decision: the person sees the decision in Mon espace.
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
- **Retirer le profil:** removes the profile from the search at once and closes all its reports. The professional sees your reason in Mon espace, cannot publish again, and loses access to the requests patients sent them. Do not say who reported them.
- **Remettre en ligne:** undoes a removal. Removed profiles are listed under the reports.

To remove a profile nobody reported, open its page, report it yourself, then remove it. Removals are saved in `auditLog`.

## Requests from patients

A patient with a confirmed email can send a request to a listed professional from the profile page. The professional accepts or declines it in Mon espace, then calls the patient.

- Admins do not see requests in `/admin`. They are private between the two people. Do not read them in Firebase unless someone asks for help with one.
- Closing the search also stops new requests. Existing ones stay in Mon espace.
- A professional gets request emails only if they confirmed their own address, and only once emails are turned on (README, "Emails"). Otherwise they have to look in Mon espace.

## The professionals' subscription

At the bottom of `/admin`, **Abonnement des professionnels** sets the prices and turns the subscription on or off. It is off at first, and publication is then free.

- **When you turn it on:** professionals already listed keep 30 free days. The others must pay before they appear.
- **When you turn it off:** every verified professional who agreed to be listed appears again.
- **New prices** only apply to the next payments.
- **Refunds** are made in the Flouci dashboard, not here.
