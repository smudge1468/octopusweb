/* Home page behaviour and routing. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap;
const home = $('#home'), section = $('.deep'), stage = $('.stage'), intro = $('.intro'), desk = $('.desk'), stops = $$('.stop'), tabs = $$('.tabs button'), svg = $('#octo'), cards = $('.cards');
const COLOURS = ['#a3143c', '#00695a', '#57279c'];
let current = null, saved = 0, at = -1;

/* open roles, listed as situations vacant */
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

/* each sheet counts its open roles */
stops.forEach((s, i) => {
  s.style.setProperty('--c', COLOURS[i]);
  tabs[i].style.setProperty('--c', COLOURS[i]);
  const id = s.querySelector('a').hash.slice(1), n = OG.roles.filter(r => r.company === id && r.open).length;
  const link = s.querySelector('.roles-link');
  if (!n) return link.remove();
  link.textContent = n === 1 ? '1 open role' : n + ' open roles';
  link.addEventListener('click', () => [...$$('#view-careers .filters button')].find(b => b.textContent === OG.companies[id])?.click());
});

/* the octopus: where its head sits, and what it is holding */
const octo = OGOctopus(svg), o = octo.state;
let box = {}, pose = { move: 0 };
function measure() {
  const w = svg.clientWidth, h = svg.clientHeight, wide = w > 860;
  if (!w) return;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const heroR = wide ? Math.min(w * .06, h * .13) : Math.min(w * .13, h * .08);
  // beside the words on wide screens, above them on phones
  o.below = !wide;
  // its body and resting arms must fit to the left of the sheets
  const room = cards.getBoundingClientRect().left - svg.getBoundingClientRect().left;
  const workR = Math.min(w * .065, h * .12, room / 9.2);
  box = { hero: wide ? [w * .77, h * .42, heroR] : [w * .5, h * .29, heroR], work: wide ? [room - workR * 4.7, h * .45, workR] : [w * .36, 0, Math.min(w * .13, h * .075)], w, h };
}
function frame(time) {
  if (current || !box.w) return;
  const k = still ? 0 : pose.move, a = box.hero, b = [...box.work];
  // on phones the octopus sits right on top of the sheet
  if (o.below && k) b[1] = Math.max(60 + b[2] * 1.6, cards.getBoundingClientRect().top - svg.getBoundingClientRect().top - b[2] * 2.75);
  o.x = a[0] + (b[0] - a[0]) * k; o.y = a[1] + (b[1] - a[1]) * k; o.r = a[2] + (b[2] - a[2]) * k;
  const sheet = stops[Math.max(at, 0)];
  if (!still) {
    const s = sheet.getBoundingClientRect(), v = svg.getBoundingClientRect();
    o.target = o.below ? [s.right - v.left - 40, s.top - v.top + 16] : [s.left - v.left + 3, s.top - v.top + Math.min(90, s.height * .3)];
  }
  octo.draw(time);
}

/* Scrolling picks the company; the arm lets go of one sheet and fetches the next. */
const ZONES = [.2, .47, .73, 1];
function choose(i) {
  if (i === at) return;
  const from = at; at = i;
  tabs.forEach((t, n) => n === i ? t.setAttribute('aria-current', 'step') : t.removeAttribute('aria-current'));
  stops.forEach((s, n) => s.classList.toggle('on', n === i));
  stage.style.setProperty('--c', COLOURS[i]);
  if (still || from < 0) return;
  const s = stops[i], dir = i > from ? 1 : -1;
  gsap.fromTo(s, { x: 60 * dir, y: 30, rotation: 5 * dir }, { x: 0, y: 0, rotation: 0, duration: .8, ease: 'expo.out', overwrite: true });
  gsap.fromTo(s.querySelectorAll('.art i'), { scaleX: 0 }, { scaleX: 1, duration: .6, stagger: .04, ease: 'power3.out', overwrite: true });
  const sign = s.querySelector('.sign');
  if (sign) gsap.fromTo(sign, { strokeDasharray: 600, strokeDashoffset: 600 }, { strokeDashoffset: 0, duration: 1.4, delay: .3, ease: 'power2.inOut', overwrite: true });
  gsap.fromTo(o, { reach: .35 }, { reach: 1, duration: .9, ease: 'expo.out', overwrite: 'auto' });
}
const progress = () => {
  const r = section.getBoundingClientRect();
  return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight || 1)));
};
let open = false;
function scrolled() {
  if (current || still) return;
  const p = progress(), working = p > .08;
  choose(p < ZONES[1] ? 0 : p < ZONES[2] ? 1 : 2);
  if (working === open) return;
  open = working;
  intro.classList.toggle('off', working);
  desk.classList.toggle('off', !working);
  gsap.to(pose, { move: working ? 1 : 0, duration: 1, ease: 'expo.inOut', overwrite: true });
  gsap.to(o, { reach: working ? 1 : 0, duration: working ? 1.1 : .6, delay: working ? .35 : 0, ease: 'expo.out', overwrite: true });
}
/* tabs, arrow keys and swipes scroll to a company, so scroll and sheet always agree */
function goTo(i) {
  if (i < 0 || i > 2) return;
  if (still) return stops[i].scrollIntoView();
  scrollTo({ top: section.offsetTop + (section.offsetHeight - innerHeight) * (ZONES[i] + ZONES[i + 1]) / 2, behavior: 'instant' });
}
tabs.forEach((t, i) => { t.onclick = () => goTo(i); });
desk.addEventListener('keydown', e => {
  const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (move && tabs[at + move]) { e.preventDefault(); goTo(at + move); tabs[at + move].focus(); }
});
let touch = null;
desk.addEventListener('pointerdown', e => { touch = { x: e.clientX, y: e.clientY }; });
desk.addEventListener('pointerup', e => {
  if (!touch || still) return;
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
  touch = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(at + (dx < 0 ? 1 : -1));
});

function start() {
  choose(0);
  if (still) {
    section.classList.add('still');
    [intro, desk].forEach(s => s.classList.remove('off'));
  }
  measure();
  addEventListener('resize', () => { measure(); if (still) frame(0); });
  addEventListener('pointermove', e => { const v = svg.getBoundingClientRect(); o.look = [e.clientX - v.left, e.clientY - v.top]; }, { passive: true });
  if (still) { o.look = [0, 0]; return frame(0); }
  gsap.ticker.add(frame);
  gsap.timeline({ repeat: -1, repeatDelay: 4 }).to(o, { blink: .08, duration: .09 }).to(o, { blink: 1, duration: .12 });
  gsap.from('.intro > *', { y: 28, autoAlpha: 0, duration: .9, stagger: .09, ease: 'expo.out', clearProps: 'all' });
  addEventListener('scroll', scrolled, { passive: true });
  scrolled();
}

/* Each company has its own address on octopusgrp.uk. Elsewhere (previews, localhost) everything stays on one. */
const DOMAIN = 'octopusgrp.uk';
const SUBS = { news: 'ft', employment: 'ea', consulting: 'bc', shares: 'shares' };
const live = location.hostname === DOMAIN || location.hostname.endsWith('.' + DOMAIN);
const here = live ? Object.keys(SUBS).find(k => location.hostname === SUBS[k] + '.' + DOMAIN) : undefined;
/* Tidy addresses (/top, /careers) on our own hosts; previews keep #links. */
const clean = live || location.hostname === 'localhost' || location.hostname.endsWith('.workers.dev');
const wanted = () => clean ? location.pathname.slice(1) : location.hash.slice(1);
/* the full address for a #link, or null if it belongs on this host */
function elsewhere(id) {
  if (!live) return null;
  if (SUBS[id]) return id === here ? null : `https://${SUBS[id]}.${DOMAIN}/`;
  return here && id ? `https://${DOMAIN}/${id === 'home' ? '' : id}` : null;
}
addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  const id = a.getAttribute('href').slice(1), url = elsewhere(id);
  if (url) { e.preventDefault(); location.assign(url); }
  else if (clean) {
    e.preventDefault();
    const path = id === 'home' || id === here ? '/' : '/' + id;
    if (location.pathname !== path) history.pushState(null, '', path);
    route();
  }
});

function route() {
  // old #links, shared before the addresses changed
  if (clean && location.hash) history.replaceState(null, '', '/' + location.hash.slice(1) + location.search);
  const moved = elsewhere(wanted());
  if (moved) return location.replace(moved);
  const id = wanted() || here || '', apply = id.startsWith('apply-');
  if (apply) renderApply(id.slice(6));
  const view = document.getElementById('view-' + (apply ? 'apply' : id));
  if (view) {
    if (!current) saved = scrollY;
    current = view;
    document.title = (view.querySelector('h1')?.textContent || 'Careers') + ', Octopus Group';
    home.hidden = true;
    $$('.view').forEach(v => v.hidden = v !== view);
    scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  if (!current) {
    const spot = id && document.getElementById(id);
    if (spot) spot.scrollIntoView({ behavior: 'instant' });
    return;
  }
  current = null;
  document.title = 'Octopus Group, a Roblox holding company';
  $$('.view').forEach(v => v.hidden = true);
  home.hidden = false;
  const target = id && id !== 'home' && document.getElementById(id);
  if (target) target.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: saved, behavior: 'instant' });
  requestAnimationFrame(() => dispatchEvent(new Event('scroll')));
}
addEventListener('hashchange', route);
addEventListener('popstate', route);
route();
start();
