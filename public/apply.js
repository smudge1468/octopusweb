/* Careers page and the three-step application. Roles come from roles.js. */
(() => {
const { roles, companies, availability } = OG;
const pages = document.getElementById('pages');
const colour = Object.fromEntries(PAGES.map(p => [p.id, p.colour]));
const store = {
  get: k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del: k => { try { localStorage.removeItem(k); } catch {} },
};
const card = r => {
  const c = el('article', { className: 'role' },
    el('p', { className: 'co-name', textContent: companies[r.company] }),
    el('h3', { textContent: r.title }),
    el('p', { textContent: r.summary }),
    r.open ? el('a', { className: 'btn', href: '#apply-' + r.id, textContent: 'Apply' })
           : el('span', { className: 'closed', textContent: 'Applications closed' }));
  c.style.setProperty('--c', colour[r.company]);
  c.dataset.company = r.company;
  return c;
};

/* careers list with company filter */
const grid = el('div', { className: 'roles' }, ...roles.map(card));
const filters = el('div', { className: 'filters', role: 'group', ariaLabel: 'Filter by company' });
[['all', 'All roles'], ...Object.entries(companies)].forEach(([id, name], i) => {
  const b = el('button', { type: 'button', className: 'btn', textContent: name });
  b.setAttribute('aria-pressed', String(i === 0));
  b.onclick = () => {
    [...filters.children].forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    [...grid.children].forEach(c => c.hidden = id !== 'all' && c.dataset.company !== id);
  };
  filters.append(b);
});
pages.append(el('article', { className: 'view', id: 'view-careers', hidden: true },
  el('div', { className: 'chead' },
    el('a', { className: 'btn', href: '#home', textContent: 'Back to Octopus Group' }),
    el('h1', { textContent: 'Work with us' }),
    el('p', { textContent: 'Choose a role. Applying takes about five minutes.' }),
    filters),
  grid));

/* open roles on each company page */
Object.keys(companies).forEach(id => {
  const view = document.getElementById('view-' + id);
  view.querySelector('.others').before(el('section', { className: 'open-roles' },
    el('h2', { textContent: 'Open roles' }),
    el('div', { className: 'roles' }, ...roles.filter(r => r.company === id).map(card))));
});

/* application */
const holder = el('article', { className: 'view', id: 'view-apply', hidden: true });
pages.append(holder);

window.renderApply = id => {
  const r = roles.find(x => x.id === id);
  holder.replaceChildren();
  const back = el('a', { className: 'btn', href: '#careers', textContent: 'All roles' });
  if (!r || !r.open) {
    holder.append(el('div', { className: 'apply' }, back, el('h1', { textContent: r ? 'Applications closed' : 'Role not found' }),
      el('p', { textContent: 'Have a look at the other roles.' })));
    return;
  }
  holder.style.setProperty('--c', colour[r.company]);
  const key = 'og-application-' + r.id;
  const data = store.get(key);
  const names = ['About you', 'Your answers', 'Check and send'];
  let step = 0, sending = false;

  const progress = el('ol', { className: 'steps' }, ...names.map(n => el('li', { textContent: n })));
  const panels = names.map(n => el('fieldset', {}, el('legend', { textContent: n })));
  const controls = [];
  function add(panel, f, control) {
    control.id = 'a-' + f.id;
    control.name = f.id;
    control.value = typeof data[f.id] === 'string' ? data[f.id] : '';
    const error = el('span', { className: 'error', id: 'e-' + f.id });
    const count = f.max && f.min ? el('span', { className: 'count' }) : '';
    control.setAttribute('aria-describedby', error.id);
    const update = () => { if (count) count.textContent = `${control.value.trim().length} of ${f.max} characters (at least ${f.min})`; };
    control.addEventListener('input', () => {
      data[f.id] = control.value;
      store.set(key, data);
      error.textContent = '';
      control.removeAttribute('aria-invalid');
      update();
    });
    update();
    panel.append(el('label', { htmlFor: control.id }, f.label, control), count, error);
    controls.push({ f, control, error, panel });
  }
  const signin = OGAuth.box(), signinError = el('span', { className: 'error' });
  panels[0].append(signin, signinError);
  OGAuth.onchange(() => { if (OGAuth.user) signinError.textContent = ''; });
  add(panels[0], { id: 'roblox', label: 'Roblox username', check: v => /^[A-Za-z0-9_]{3,20}$/.test(v) || 'Use 3 to 20 letters, numbers or underscores, without the @.' },
    el('input', { maxLength: 20, autocomplete: 'off' }));
  const robloxInput = controls[0].control;
  OGRoblox(robloxInput, robloxInput.closest('label'));
  add(panels[0], { id: 'availability', label: 'How much time can you give?', check: v => availability.includes(v) || 'Choose one.' },
    el('select', {}, el('option', { value: '', textContent: 'Choose one' }), ...availability.map(a => el('option', { value: a, textContent: a }))));
  r.questions.forEach(f => add(panels[1], f, el('textarea', { rows: 5, maxLength: f.max })));

  const review = el('dl');
  const confirm = el('input', { type: 'checkbox', id: 'a-confirm' });
  const confirmError = el('span', { className: 'error' });
  panels[2].append(review, el('label', { className: 'tick', htmlFor: 'a-confirm' }, confirm, 'My answers are my own, and they contain no real names or personal details.'), confirmError);
  confirm.onchange = () => confirmError.textContent = '';

  const prev = el('button', { type: 'button', className: 'btn', textContent: 'Back' });
  const next = el('button', { className: 'btn solid' });
  const status = el('p', { className: 'status' });
  status.setAttribute('role', 'status');
  const trap = el('input', { name: 'website', tabIndex: -1, autocomplete: 'off', className: 'trap' });
  trap.setAttribute('aria-hidden', 'true');
  const captcha = OGCaptcha();
  const form = el('form', { noValidate: true }, ...panels, trap, captcha.box, el('div', { className: 'row' }, prev, next), status);

  function valid(panel) {
    let first = null;
    controls.filter(c => c.panel === panel).forEach(({ f, control, error }) => {
      const v = control.value.trim();
      let message = '';
      if (f.check) { const ok = f.check(v); if (ok !== true) message = ok; }
      else if (v.length < f.min) message = `Write at least ${f.min} characters.`;
      else if (v.length > f.max) message = `Keep this to ${f.max} characters.`;
      error.textContent = message;
      if (message) { control.setAttribute('aria-invalid', 'true'); first ||= control; }
    });
    if (panel === panels[0]) {
      signinError.textContent = OGAuth.user ? '' : 'Sign in with Discord to continue.';
      if (!OGAuth.user) first ||= signin;
    }
    first?.focus();
    return !first;
  }
  function show(n, move) {
    step = n;
    panels.forEach((p, i) => p.hidden = i !== n);
    [...progress.children].forEach((li, i) => { li.className = i <= n ? 'done' : ''; i === n ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); });
    prev.hidden = n === 0;
    next.textContent = n === 2 ? 'Send application' : 'Continue';
    status.replaceChildren();
    captcha.box.hidden = n !== 2;
    if (n === 2) captcha.show();
    if (n === 2) review.replaceChildren(el('dt', { textContent: 'Discord' }), el('dd', { textContent: OGAuth.user?.name ?? 'Not signed in' }), ...controls.flatMap(({ f, control }) => [el('dt', { textContent: f.label }), el('dd', { textContent: control.value.trim() })]));
    if (move) { scrollTo(0, 0); panels[n].querySelector('input,select,textarea')?.focus({ preventScroll: true }); }
  }
  prev.onclick = () => show(step - 1, true);

  function notSent(message) {
    const text = [`Application: ${r.title}, ${companies[r.company]}`, ...controls.map(({ f, control }) => `\n${f.label}\n${control.value.trim()}`)].join('\n');
    const box = el('textarea', { readOnly: true, rows: 8, value: text, ariaLabel: 'Your application as text' });
    const copy = el('button', { type: 'button', className: 'btn', textContent: 'Copy application' });
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
      catch { box.select(); copy.textContent = 'Select all and copy'; }
    };
    status.replaceChildren(message + ' Your answers are still here. You can copy them and send them to us on ', out('Discord'), '.', box, copy);
  }

  form.onsubmit = async e => {
    e.preventDefault();
    if (sending) return;
    if (step < 2) { if (valid(panels[step])) show(step + 1, true); return; }
    for (let i = 0; i < 2; i++) { show(i, false); if (!valid(panels[i])) { valid(panels[i]); return; } }
    show(2, false);
    if (!confirm.checked) { confirmError.textContent = 'Tick the box to send.'; confirm.focus(); return; }
    sending = true; next.disabled = prev.disabled = true; status.textContent = 'Sending…';
    const fields = Object.fromEntries(controls.map(({ f, control }) => [f.id, control.value.trim()]));
    try {
      const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'application', captcha: captcha.token(), role: r.id, fields: { ...fields, website: trap.value } }) });
      if (res.status === 429) notSent('Too many tries. Wait a minute, then send again.');
      else if (res.status === 401) notSent('Your Discord sign-in has ended. Go back to the first step and sign in again.');
      else if (res.status === 422) notSent('No Roblox account has that username. Go back to the first step and check it.');
      else if (res.status === 428) { captcha.show(); notSent('Complete the security check, then send again.'); }
      else {
        if (!res.ok) throw new Error(res.status);
        const { reference } = await res.json();
        if (!reference) throw new Error('No reference');
        store.del(key);
        form.replaceWith(el('div', { className: 'sent' },
          el('h2', { textContent: 'Application sent' }),
          el('p', { textContent: `Your reference is ${reference}. Keep a note of it. We will contact you on Discord.` }),
          el('a', { className: 'btn solid', href: '#careers', textContent: 'See other roles' })));
        progress.remove();
      }
    } catch { notSent('That did not send.'); }
    captcha.reset();
    sending = false; next.disabled = prev.disabled = false;
  };

  holder.append(el('div', { className: 'apply' }, back,
    el('p', { className: 'co-name', textContent: companies[r.company] }),
    el('h1', { textContent: r.title }),
    el('p', { textContent: r.summary + ' Your draft saves on this device as you type.' }),
    progress, form));
  show(0, false);
};
})();
