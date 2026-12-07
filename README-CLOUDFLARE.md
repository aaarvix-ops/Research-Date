# Cloudflare deployment

The site is packaged as a Cloudflare Worker with Static Assets and a D1 database. The Worker serves the participant site and its API; D1 stores responses and admin sessions.

## Prerequisites

- A Cloudflare account with permission to create Workers and D1 databases.
- Node.js 18+ and npm.
- A strong admin password (16+ characters recommended).

## Deploy

Open PowerShell in this folder and run:

```powershell
npx wrangler login
npx wrangler d1 create chaya-conversations
```

Copy the D1 `database_id` printed by Wrangler into `wrangler.jsonc`, replacing `REPLACE_AFTER_D1_CREATE`. Then create the tables and add the admin password as an encrypted Worker secret:

```powershell
npx wrangler d1 execute chaya-conversations --remote --file=./schema.sql
npx wrangler secret put ADMIN_PASSWORD
```

Enter the password when prompted. Deploy the site:

```powershell
npx wrangler deploy
```

Wrangler prints a `workers.dev` URL. Open it and select **Admin** to sign in. Keep the password private.

## Connect `research.oruchaya.app`

The domain must be in a Cloudflare account/zone you control. In the Cloudflare dashboard, open **Workers & Pages → chaya-conversations → Settings → Domains & Routes → Add → Custom Domain** and add `research.oruchaya.app`. Follow the verification and DNS prompts. The `workers.dev` URL works while the custom domain is being configured.

## Update the site

Edit the files in `public`, then run `npx wrangler deploy` again. Keep the D1 ID and database; routine code deployment does not recreate or erase the database.

## Privacy notes

Survey responses are stored in D1. Admin sessions use hashed tokens and expire after eight hours; failed logins are rate-limited. Early-access email is requested only after explicit opt-in, but this MVP stores it in the same response record. Set an appropriate retention policy, control Cloudflare account access, and securely handle CSV exports. The MVP does not include MFA, admin roles, Malayalam copy, or self-service consent withdrawal. Review the data flow and participant privacy notice before public recruitment.
