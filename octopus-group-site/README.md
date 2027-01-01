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

## Roles and applications
Edit public/roles.js to change roles or questions. Set open: false to close a role.
Upload the change to GitHub and Cloudflare redeploys. Applications arrive in Discord with a reference code.
The site does not store applications or accept and reject them; do that in Discord.

## The station scene
`public/station.js` draws the 3D platform and train. It loads Three.js from jsdelivr. Company names on the carriages are in the `CARS` list at the top of that file. If 3D is unavailable, or the visitor has reduced motion turned on, a photo and three signs are shown instead.
