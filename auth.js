// Discord sign-in (OAuth2 authorisation code flow). Only the "identify" scope is requested.
// The session is a signed cookie; no Discord token is kept.
const DOMAIN = 'octopusgrp.uk';
const live = (host) => host === DOMAIN || host.endsWith('.' + DOMAIN);
const enc = new TextEncoder();
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const key = (secret) => crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

async function seal(secret, data, seconds) {
  const body = b64(enc.encode(JSON.stringify({ ...data, exp: Math.floor(Date.now() / 1000) + seconds })));
  return body + '.' + b64(await crypto.subtle.sign('HMAC', await key(secret), enc.encode(body)));
}
async function open(secret, value, kind) {
  try {
    const [body, mac] = value.split('.');
    if (!(await crypto.subtle.verify('HMAC', await key(secret), unb64(mac), enc.encode(body)))) return null;
    const data = JSON.parse(new TextDecoder().decode(unb64(body)));
    return data.kind === kind && data.exp > Date.now() / 1000 ? data : null;
  } catch { return null; }
}
const read = (req, name) => (req.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(name + '='))?.slice(name.length + 1) ?? '';
const cookie = (url, name, value, seconds) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seconds}` + (live(url.hostname) ? `; Domain=${DOMAIN}` : '');
const missing = (env) => ['DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET', 'SESSION_SECRET'].filter((name) => !env[name]);

export async function session(req, env) {
  return env.SESSION_SECRET ? open(env.SESSION_SECRET, read(req, 'og_session'), 'session') : null;
}

// Only ever send people back to this site.
function safeReturn(url, value) {
  try {
    const to = new URL(value, url.origin);
    if (to.origin === url.origin || (live(url.hostname) && to.protocol === 'https:' && live(to.hostname))) return to.href;
  } catch {}
  return url.origin + '/';
}
const callbackUrl = (url) => (live(url.hostname) ? `https://${DOMAIN}` : url.origin) + '/api/auth/callback';
const redirect = (to, cookies = []) => {
  const headers = new Headers({ Location: to, 'Cache-Control': 'no-store' });
  cookies.forEach((c) => headers.append('Set-Cookie', c));
  return new Response(null, { status: 302, headers });
};
const json = (data, headers = {}) => Response.json(data, { headers: { 'Cache-Control': 'no-store', ...headers } });

export async function auth(req, env) {
  const url = new URL(req.url);
  const path = url.pathname.slice('/api/auth/'.length);

  if (path === 'me') {
    const user = await session(req, env);
    return json({ user: user ? { name: user.name } : null });
  }
  if (path === 'logout' && req.method === 'POST') {
    const origin = req.headers.get('origin');
    if (origin && origin !== url.origin) return new Response(null, { status: 403 });
    return json({ user: null }, { 'Set-Cookie': cookie(url, 'og_session', '', 0) });
  }
  const unset = missing(env); // names only, never values
  if (unset.length) return new Response(`Discord sign-in is not set up yet. Missing: ${unset.join(', ')}`, { status: 503 });

  if (path === 'login') {
    const state = crypto.randomUUID();
    const back = safeReturn(url, url.searchParams.get('return') ?? '/');
    const query = new URLSearchParams({ response_type: 'code', client_id: env.DISCORD_CLIENT_ID, scope: 'identify', state, redirect_uri: callbackUrl(url) });
    return redirect(`https://discord.com/oauth2/authorize?${query}`, [cookie(url, 'og_state', await seal(env.SESSION_SECRET, { kind: 'state', state, back }, 600), 600)]);
  }
  if (path === 'callback') {
    const saved = await open(env.SESSION_SECRET, read(req, 'og_state'), 'state');
    if (!saved || url.searchParams.get('state') !== saved.state) return new Response('That sign-in link has expired. Go back to the site and try again.', { status: 400 });
    const done = [cookie(url, 'og_state', '', 0)];
    const code = url.searchParams.get('code');
    if (!code) return redirect(saved.back, done); // cancelled on Discord
    try {
      const token = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: callbackUrl(url), client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET }).toString(),
      });
      if (!token.ok) throw new Error(`token ${token.status}`);
      const me = await fetch('https://discord.com/api/users/@me', { headers: { Authorization: `Bearer ${(await token.json()).access_token}` } });
      if (!me.ok) throw new Error(`user ${me.status}`);
      const user = await me.json();
      if (!user.id || !user.username) throw new Error('no user');
      done.push(cookie(url, 'og_session', await seal(env.SESSION_SECRET, { kind: 'session', id: user.id, name: user.username }, 604800), 604800));
      return redirect(saved.back, done);
    } catch (error) {
      console.error(`Discord sign-in failed: ${error.message}`);
      return new Response('Discord sign-in failed. Go back to the site and try again.', { status: 502 });
    }
  }
  return new Response('Not found', { status: 404 });
}
