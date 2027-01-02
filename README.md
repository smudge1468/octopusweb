# Octopus Group site

## Put it online (Cloudflare Workers)
1. Upload this folder's contents to a GitHub repository.
2. In the Cloudflare dashboard, open Workers & Pages, create a Worker by importing that repository.
   Name it `octopus-group` (it must match `name` in wrangler.jsonc). Leave the build command empty;
   the deploy command is `npx wrangler deploy`.
3. In the Cloudflare dashboard open Turnstile and add a widget (the captcha). Add your site's
   address as its hostname and leave the mode on Managed. It gives you a site key and a secret key.
4. Open the Worker > Settings > Variables and Secrets. Add these five, each with type **Secret**, then Deploy:

| Name              | Receives                                  |
|-------------------|-------------------------------------------|
| WEBHOOK_SHARES    | Share interest                            |
| WEBHOOK_FT        | The Financial Times, including anonymous tips and its job applications |
| WEBHOOK_GENERAL   | Employment Advice and Business Consulting, including job applications |
| TURNSTILE_SITEKEY | The captcha's site key            |
| TURNSTILE_SECRET  | The captcha's secret key          |

Forms refuse to send until both captcha values are set.

5. Send one test through each form.

Use type Secret, not Text: a Text variable is removed by the next deploy.
Never put a webhook URL in any file here.

Without GitHub: in this folder run `npm install`, `npx wrangler login`, `npm run deploy`, then
`npx wrangler secret put WEBHOOK_SHARES` (and the same for the other four).

### If forms fail with "Could not deliver"
Discord sometimes blocks Cloudflare's shared addresses. Look at the Worker's logs: a line saying
`Discord returned 429` or `403` means this has happened. Visitors are shown their text to copy into Discord.

## Addresses
| Address | Shows |
|---|---|
| octopusgrp.uk | Home, careers and applications |
| ft.octopusgrp.uk | The Financial Times |
| ea.octopusgrp.uk | Employment Advice |
| bc.octopusgrp.uk | Business Consulting |
| shares.octopusgrp.uk | Share interest |

octopusgrp.uk must be added to your Cloudflare account (status Active) before you deploy, with no existing
DNS records for these names. Deploying creates them. In the Turnstile widget, add `octopusgrp.uk` as a hostname.
To change a prefix, edit `SUBS` in public/main.js and `routes` in wrangler.jsonc.

## Discord sign-in
Forms (except anonymous tips) need visitors to sign in with Discord.
1. At https://discord.com/developers/applications create an application, then open **OAuth2**.
2. Under Redirects add `https://octopusgrp.uk/api/auth/callback` and save.
3. In the Worker add three secrets of type **Secret**: `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`
   (both from that OAuth2 page) and `SESSION_SECRET` (any random text of 40 or more characters).
   Changing `SESSION_SECRET` signs everyone out.

## Roblox lookup
Typing a Roblox username shows the account's avatar, names and ID (`src/roblox.js`, no key needed).
Submissions include the ID, and a username that does not exist is refused. If Roblox does not answer,
the form still sends and says the account was not checked.

## Roles and applications
Edit public/roles.js to change roles or questions. Set open: false to close a role.
Upload the change to GitHub and Cloudflare redeploys. Applications arrive in Discord with a reference code.
The site does not store applications or accept and reject them; do that in Discord.

## The octopus
`public/arms.js` draws the octopus; `public/main.js` moves it between the three company sheets. With reduced motion turned on, it rests and the sheets are listed.
