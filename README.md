# Chaya Conversations

A small, self-hosted research portal for Oru Chaya?. Participants can respond without an account; the founding team can sign in to review aggregated response counts, read individual submissions, delete a response, and export CSV.

## Run locally

Requires Node.js 18 or newer. From this folder:

```powershell
$env:ADMIN_PASSWORD = "choose-a-unique-password-at-least-12-characters"
node server.js
```

Open `http://localhost:3000`. Select **Admin** to sign in with the same password. Responses are stored in `data/responses.json` with restrictive file permissions. Set `DATA_DIR` to a persistent private volume when hosting so responses survive redeployments. Set `NODE_ENV=production` behind HTTPS to enable secure admin cookies.

## Deploy

Deploy this folder to a Node.js host that supports Node 18+, persistent private storage, HTTPS, and environment variables. Set `ADMIN_PASSWORD` (12+ characters), `DATA_DIR` (persistent writable path), and `NODE_ENV=production`. Keep the data directory outside any publicly served folder, restrict server/file access, and arrange encrypted backups and retention/deletion procedures before inviting participants. The app has no third-party analytics or AI processing.

## Current scope

- Adult confirmation and research consent required before submission.
- No account required; demographic questions are optional.
- Branching based on current, former/brief, or never-used dating apps.
- Problem discovery appears before Oru Chaya? concept questions.
- Early-access email is optional and only requested after an explicit opt-in; it is stored with that response for this first version.
- Admin dashboard shows only actual collected data; no seeded metrics or fake responses.
- Admin sign-in, eight-hour session, login throttling, basic submission rate limit, CSV download, and response deletion.

## Important before a public launch

This is a useful hosted MVP, not a completed production security or legal review. Use HTTPS, a private persistent data volume, backups, and a unique strong admin password. The first version stores response records (including any opted-in email) together in a local JSON data file and does not yet provide MFA, roles, self-service consent withdrawal, encrypted-at-rest storage, or separation of contact details from research records. Avoid collecting identifying or intimate information in free-text answers. Add a privacy notice with a contact and retention period, and have the data flow reviewed for applicable Indian data-protection requirements before public recruitment. Malayalam UI, interviews, campaign builder, and AI analysis are not implemented in this first version.
