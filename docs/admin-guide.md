# Admin guide: verifying professionals

You need an admin account: see "Admin accounts" in the [README](../README.md). After you get the role, sign out and sign in again.

## Review a request

1. Open **Mon espace → Vérifier les professionnels** (or go to `/admin`). Requests are listed oldest first.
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
- To withdraw a verification, change `professional.verificationStatus` to `rejected` in Firestore (`users/{uid}`) and add a `professional.rejectionReason`. This is not logged, so tell the team.
