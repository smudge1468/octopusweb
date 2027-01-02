// Looks up a public Roblox profile. The browser cannot call these APIs itself, so the Worker does.
export const USERNAME = /^[A-Za-z0-9_]{3,20}$/;
const ask = async (url, init) => {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`Roblox returned ${res.status}`);
  return res.json();
};

// The account for a username, or null if there is none. Throws if Roblox cannot be reached.
export async function findUser(username) {
  const { data } = await ask('https://users.roblox.com/v1/usernames/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
  });
  const user = data?.[0];
  return user ? { id: user.id, name: user.name, displayName: user.displayName } : null;
}

async function headshot(id) {
  try {
    const { data } = await ask(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${id}&size=150x150&format=Png&isCircular=false`);
    return data?.[0]?.imageUrl || null;
  } catch { return null; }
}

export async function lookup(req, env) {
  const json = (data, status = 200, cache = 'no-store') => Response.json(data, { status, headers: { 'Cache-Control': cache } });
  if (req.method !== 'GET') return json({}, 405);
  const username = new URL(req.url).searchParams.get('username') ?? '';
  if (!USERNAME.test(username)) return json({}, 400);
  const { success } = await env.LOOKUP_LIMITER.limit({ key: req.headers.get('cf-connecting-ip') ?? 'unknown' });
  if (!success) return json({}, 429);
  try {
    const user = await findUser(username);
    if (!user) return json({ user: null }, 200, 'private, max-age=60');
    return json({ user: { ...user, avatar: await headshot(user.id) } }, 200, 'private, max-age=300');
  } catch (error) {
    console.error(error.message);
    return json({}, 502);
  }
}
