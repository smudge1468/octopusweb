// Receives sign-ups and applications and forwards them to Discord.
// Runs on Cloudflare Workers. Webhook URLs live only in the Worker's secrets.
import '../public/roles.js';
import { auth, session } from './auth.js';
import { USERNAME, findUser, lookup } from './roblox.js';

const { roles, companies, availability } = globalThis.OG;
const FORMS = {
  news:       { env: 'WEBHOOK_FT',      title: 'The Financial Times' },
  shares:     { env: 'WEBHOOK_SHARES',  title: 'Shares' },
  employment: { env: 'WEBHOOK_GENERAL', title: 'Employment Advice' },
  consulting: { env: 'WEBHOOK_GENERAL', title: 'Business Consulting' },
};

const text = (v) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : '');
const escape = (v) => v.replace(/[\\`*_~|>\[\]()#-]/g, '\\$&');
const reply = (status, message, extra = {}) => Response.json({ message, ...extra }, { status });

// Splits long answers so nothing is cut off by Discord's 1024 character field limit.
function toFields(name, value) {
  const parts = [];
  let rest = escape(value) || '-';
  while (rest.length > 1024) {
    let at = 1024;
    if (/(^|[^\\])(\\\\)*\\$/.test(rest.slice(0, at))) at -= 1; // keep an escape with its character
    parts.push(rest.slice(0, at));
    rest = rest.slice(at);
  }
  parts.push(rest);
  return parts.map((v, i) => ({ name: (i ? `${name} (continued)` : name).slice(0, 256), value: v }));
}

// Discord allows 25 fields and 6000 characters per message.
function toMessages(title, fields) {
  const groups = [[]];
  let size = 0;
  for (const f of fields) {
    const length = f.name.length + f.value.length;
    const group = groups.at(-1);
    if (group.length && (size + length > 5500 || group.length === 25)) {
      groups.push([]);
      size = 0;
    }
    groups.at(-1).push(f);
    size += length;
  }
  return groups.map((g, i) => ({
    embeds: [{ title: groups.length > 1 ? `${title} (${i + 1} of ${groups.length})` : title, color: 0xff7448, fields: g, timestamp: new Date().toISOString() }],
    allowed_mentions: { parse: [] },
  }));
}

async function send(url, message) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(message) });
    if (res.ok) return true;
    if (res.status !== 429 || attempt) {
      console.error(`Discord returned ${res.status}`);
      return false;
    }
    const wait = Math.min(Number(res.headers.get('retry-after')) || 1, 3);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
  return false;
}

function application(body, f, who) {
  const role = roles.find((r) => r.id === body.role);
  if (!role) return { error: reply(400, 'Unknown role') };
  if (!role.open) return { error: reply(403, 'Applications for this role are closed') };
  const roblox = text(f.roblox);
  if (!/^[A-Za-z0-9_]{3,20}$/.test(roblox)) return { error: reply(400, 'Invalid Roblox username') };
  if (!availability.includes(f.availability)) return { error: reply(400, 'Invalid availability') };

  const fields = [...toFields('Roblox username', roblox), ...toFields('Discord', who), ...toFields('Availability', f.availability)];
  for (const q of role.questions) {
    const answer = text(f[q.id]);
    if (answer.length < q.min || answer.length > q.max) return { error: reply(400, `Invalid answer: ${q.id}`) };
    fields.push(...toFields(q.label, answer));
  }
  const reference = 'OG-' + crypto.randomUUID().slice(0, 8).toUpperCase();
  return {
    env: role.company === 'news' ? 'WEBHOOK_FT' : 'WEBHOOK_GENERAL',
    title: `Application ${reference}: ${role.title}, ${companies[role.company]}`,
    fields,
    reference,
  };
}

// Anonymous tips: nothing about the sender is read or forwarded.
function tip(f) {
  const story = text(f.tip);
  if (story.length < 20 || story.length > 1500) return { error: reply(400, 'Tip must be 20 to 1500 characters') };
  const subject = text(f.subject).slice(0, 100);
  return { env: 'WEBHOOK_FT', title: 'Anonymous tip', fields: [...(subject ? toFields('About', subject) : []), ...toFields('Tip', story)] };
}

// A tip the sender has chosen to put their Discord name to.
function namedTip(f, who) {
  const result = tip(f);
  if (result.error) return result;
  return { ...result, title: 'Tip from a named source', fields: [...toFields('Discord', who), ...result.fields] };
}

function interest(type, f, who) {
  const roblox = text(f.roblox).slice(0, 60);
  if (!roblox) return { error: reply(400, 'Roblox username is required') };
  const fields = [...toFields('Roblox username', roblox), ...toFields('Discord', who)];
  if (type === 'shares') {
    const amount = Number(f.amount);
    if (!Number.isInteger(amount) || amount < 1 || amount > 100000) return { error: reply(400, 'Invalid amount') };
    fields.push(...toFields('Shares', String(amount)));
  } else {
    fields.push(...toFields('Request', text(f.service).slice(0, 120)));
  }
  fields.push(...toFields('Notes', text(f.notes).slice(0, 800)));
  return { env: FORMS[type].env, title: `New interest: ${FORMS[type].title}`, fields };
}

// Asks Cloudflare whether the captcha token is genuine. The visitor's address is not passed on.
async function human(secret, token) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, response: token }),
  });
  return res.ok && (await res.json()).success === true;
}

async function register(req, env) {
  if (req.method !== 'POST') return reply(405, 'Method not allowed');
  const origin = req.headers.get('origin');
  if (origin && origin.replace(/^https?:\/\//, '') !== new URL(req.url).host) return reply(403, 'Forbidden');

  // Five sends a minute for each visitor.
  const { success } = await env.LIMITER.limit({ key: req.headers.get('cf-connecting-ip') ?? 'unknown' });
  if (!success) return reply(429, 'Too many tries');

  let body;
  try {
    const raw = await req.text();
    if (raw.length > 20000) return reply(413, 'Too large');
    body = JSON.parse(raw);
  } catch {
    return reply(400, 'Bad request');
  }
  const type = body?.type;
  const isApplication = type === 'application';
  if (!isApplication && type !== 'tip' && type !== 'namedtip' && !Object.hasOwn(FORMS, type)) return reply(400, 'Unknown form');
  const f = body.fields ?? {};
  // Hidden field that only bots fill in: accept quietly and send nothing.
  if (f.website) return reply(200, 'OK', { reference: 'OG-RECEIVED' });

  // Everything except the anonymous tip needs a Discord sign-in. Anonymous tips never look at the cookie.
  let who = '';
  if (type !== 'tip') {
    const user = await session(req, env);
    if (!user) return reply(401, 'Sign in with Discord first');
    who = `${user.name} (ID ${user.id})`;
  }

  const result = isApplication ? application(body, f, who)
    : type === 'tip' ? tip(f)
    : type === 'namedtip' ? namedTip(f, who)
    : interest(type, f, who);
  if (result.error) return result.error;

  const url = env[result.env];
  if (!url) {
    console.error(`Missing secret ${result.env}`);
    return reply(503, 'Sign-ups are not set up yet');
  }
  if (!env.TURNSTILE_SECRET) {
    console.error('Missing secret TURNSTILE_SECRET');
    return reply(503, 'Sign-ups are not set up yet');
  }
  try {
    if (!(await human(env.TURNSTILE_SECRET, body.captcha))) return reply(428, 'Security check needed');
  } catch (error) {
    console.error(`Captcha check failed: ${error.name}`);
    return reply(502, 'Could not check the captcha');
  }
  // Add the Roblox ID, so staff know exactly which account it is.
  if (type !== 'tip' && type !== 'namedtip') {
    const name = text(f.roblox);
    let account;
    try {
      account = USERNAME.test(name) ? await findUser(name) : null;
    } catch (error) {
      console.error(error.message); // Roblox being down must not stop sign-ups
    }
    if (account === null) return reply(422, 'No Roblox account has that username');
    result.fields.splice(1, 0, ...toFields('Roblox account', account
      ? `${account.name}, ID ${account.id}`
      : 'Not checked (Roblox did not answer)'));
  }
  try {
    for (const message of toMessages(result.title, result.fields)) {
      if (!(await send(url, message))) return reply(502, 'Could not deliver');
    }
  } catch (error) {
    console.error(`Delivery failed: ${error.name}`);
    return reply(502, 'Could not deliver');
  }
  return reply(200, 'OK', result.reference ? { reference: result.reference } : {});
};

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/register') return register(req, env);
    if (pathname === '/api/roblox') return lookup(req, env);
    if (pathname.startsWith('/api/auth/')) return auth(req, env);
    // The site key is public; the matching secret never leaves the server.
    if (pathname === '/api/config') return Response.json({ sitekey: env.TURNSTILE_SITEKEY ?? '' });
    return env.ASSETS.fetch(req);
  },
};
