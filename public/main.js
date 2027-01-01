/* Home page behaviour and routing. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const home = $('#home'), section = $('.station'), intro = $('.intro'), hint = $('.hint'), dock = $('.dock'), stops = $$('.stop'), tabs = $$('.map button');
let station = null, current = null, saved = 0;

/* open roles, listed like departures */
const board = $('.departures ul');
OG.roles.forEach((r, i) => {
  const a = el('a', { href: r.open ? '#apply-' + r.id : '#careers' },
    el('span', { textContent: r.title }), el('span', { textContent: OG.companies[r.company] }), el('span', { textContent: r.open ? 'Apply' : 'Closed' }));
  const li = el('li', {}, a);
  li.style.setProperty('--i', i);
  board.append(li);
});
new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('run'); io.disconnect(); } }), { threshold: .15 })
  .observe($('.departures'));

/* tab labels sit in their own pill, and each card counts its open roles */
tabs.forEach(t => t.replaceChildren(el('span', { textContent: t.textContent })));
stops.forEach(s => {
  const id = s.querySelector('a').hash.slice(1), n = OG.roles.filter(r => r.company === id && r.open).length;
  const link = s.querySelector('.roles-link');
  if (!n) return link.remove();
  link.textContent = n === 1 ? '1 open role' : n + ' open roles';
  link.addEventListener('click', () => [...$$('#view-careers .filters button')].find(b => b.textContent === OG.companies[id])?.click());
});

/* Scrolling picks the stop; the train then travels there at its own pace. */
const ZONES = [.42, .57, .72, .87];   // where each stop's stretch of scrolling begins and ends
let at = -1, snap = null;   // snap: show the scrolled-to place at once, with no smoothing
function choose(i) {
  if (i === at) return;
  at = i;
  station?.stop(i);
  dock.style.setProperty('--c', tabs[i].style.getPropertyValue('--c'));
  tabs.forEach((t, n) => n === i ? t.setAttribute('aria-current', 'step') : t.removeAttribute('aria-current'));
  stops.forEach((s, n) => s.classList.toggle('on', n === i));
}
function signs(p) {
  intro.classList.toggle('off', p > .07);
  hint.style.opacity = p > .03 ? 0 : 1;
  dock.classList.toggle('off', p < .39 || p > .885);
  choose(p < ZONES[1] ? 0 : p < ZONES[2] ? 1 : 2);
}
/* the line map, arrow keys and swipes scroll to a stop, so scroll and train always agree */
function goTo(i) {
  if (i < 0 || i > 2) return;
  const top = section.offsetTop + (section.offsetHeight - innerHeight) * (ZONES[i] + ZONES[i + 1]) / 2;
  scrollTo({ top, behavior: 'instant' });
  snap?.();
}
tabs.forEach((t, i) => { t.onclick = () => goTo(i); });
dock.addEventListener('keydown', e => {
  const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (move && tabs[at + move]) { e.preventDefault(); goTo(at + move); tabs[at + move].focus(); }
});
let touch = null;
$('.stage').addEventListener('pointerdown', e => { touch = { x: e.clientX, y: e.clientY }; });
$('.stage').addEventListener('pointerup', e => {
  if (!touch || dock.classList.contains('off') || section.classList.contains('still')) return;
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
  touch = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(at + (dx < 0 ? 1 : -1));
});
const progress = () => {
  const r = section.getBoundingClientRect();
  return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight || 1)));
};
function goStill() {
  station = null;
  section.classList.add('still');
  section.classList.remove('live');
  [intro, dock].forEach(s => s.classList.remove('off'));
}

async function ride() {
  if (still) return goStill();
  try {
    const probe = document.createElement('canvas');
    if (!probe.getContext('webgl2')) throw new Error('no WebGL');
    await Promise.race([Promise.all([document.fonts.load('800 90px Overpass'), document.fonts.load('800 60px Doto')]), new Promise(r => setTimeout(r, 2500))]);
    const { createStation } = await import('./station.js');
    station = createStation($('#scene'), id => location.hash = id, v => dock.style.setProperty('--at', Math.min(2, Math.max(0, v)).toFixed(3)));
    at = -1;
    $('#scene').addEventListener('webglcontextlost', goStill);
  } catch (e) { console.warn(e); return goStill(); }

  const state = { p: progress() };
  const draw = () => { if (current) return; station?.set(state.p); signs(state.p); };
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const to = gsap.quickTo(state, 'p', { duration: .55, ease: 'power3.out', onUpdate: draw });
    snap = () => { const p = progress(); to(p, p); state.p = p; draw(); };
    addEventListener('scroll', () => { if (!current) to(progress()); }, { passive: true });
  } else addEventListener('scroll', () => { state.p = progress(); draw(); }, { passive: true });
  state.p = progress();
  station.set(state.p); station.redraw(); signs(state.p);
  section.classList.add('live');
}

function route() {
  const id = location.hash.slice(1), apply = id.startsWith('apply-');
  if (apply) renderApply(id.slice(6));
  const view = document.getElementById('view-' + (apply ? 'apply' : id));
  if (view) {
    if (!current) saved = scrollY;
    current = view;
    home.hidden = true;
    $$('.view').forEach(v => v.hidden = v !== view);
    scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  if (!current) return;
  current = null;
  $$('.view').forEach(v => v.hidden = true);
  home.hidden = false;
  const target = id && id !== 'home' && document.getElementById(id);
  if (target) target.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: saved, behavior: 'instant' });
  requestAnimationFrame(() => dispatchEvent(new Event('scroll')));
}
addEventListener('hashchange', route);
route();
ride();
