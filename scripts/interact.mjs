// Functional checks: navigation, menu, treatment pickers, booking message, keyboard, reduced motion and no-WebGL fallbacks.
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:4310';
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const ok = (n, v, x = '') => console.log(v ? 'PASS' : 'FAIL', n, x);
const errs = [];
const open = async (o) => {
  const c = await b.newContext(o);
  const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 200)));
  await p.goto(base, { waitUntil: 'load' });
  return p;
};
const top = (p, id) => p.evaluate((i) => Math.round(document.getElementById(i).getBoundingClientRect().top - document.querySelector('header').offsetHeight), id);

const p = await open({ viewport: { width: 1440, height: 900 } });
await p.waitForSelector('.ritual-canvas[data-ready="true"]', { timeout: 30000 });
for (const id of ['massages', 'facials', 'nails', 'hair', 'about', 'visit']) {
  await p.click(`header nav a[href="#${id}"]`);
  await p.waitForTimeout(1500);
  const t = await top(p, id);
  const cur = await p.evaluate(() => document.querySelector('header [aria-current]')?.getAttribute('href') ?? null);
  ok(`nav ${id}`, Math.abs(t) <= 1 && (id === 'visit' || cur === `#${id}`) && p.url().endsWith('#' + id), `offset ${t}px`);
}
await p.click('.bar-logo');
await p.waitForTimeout(1800);
ok('logo returns home', (await p.evaluate(() => scrollY)) < 2);
await p.mouse.move(1000, 500);
for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(30); }
await p.waitForTimeout(2200);
const rest = await p.evaluate(() => Math.min(...[...document.querySelectorAll('[data-stop]')].map((s) => Math.abs(s.getBoundingClientRect().top - document.querySelector('header').offsetHeight))));
ok('wheel settles on a full section', rest <= 1, `${rest}px`);
await p.click('header nav a[href="#massages"]');
await p.waitForTimeout(1500);
await p.hover('.massage-list li:nth-child(5) button');
await p.waitForTimeout(350);
await p.screenshot({ path: process.argv[3] + '/ripple.png' });
ok('massage picker updates link', (await p.getAttribute('.massages .btn', 'href')).includes('Divine%20Flower%20Bath'));
await p.click('header nav a[href="#facials"]');
await p.waitForTimeout(1500);
for (const [n, name] of [[4, 'Exosomes Anti-Ageing'], [2, 'Deep Cleaning & Detox'], [1, 'Ultra Calming']]) {
  const at = await p.locator(`.panel:nth-child(${n}) strong`).boundingBox();
  await p.mouse.click(at.x + 20, at.y + 24);
  await p.waitForTimeout(1000);
  ok(`facial panel opens: ${name}`, (await p.getAttribute(`.panel:nth-child(${n})`, 'data-open')) === 'true' && (await p.textContent('.facials .btn')).includes(name));
}
await p.focus('.locks li:nth-child(9) button');
ok('keyboard focus selects hair treatment', (await p.textContent('.hair h3')) === 'Davines Renewal Ritual');
await p.evaluate(() => { window.__u = ''; window.open = (u) => ((window.__u = u), null); });
await p.selectOption('[name=treatment]', 'Inka Flow');
await p.fill('[name=date]', '2027-01-15');
await p.selectOption('[name=guests]', '2 guests');
await p.fill('[name=name]', 'Test');
await p.click('.visit button[type=submit]');
console.log('     message:', decodeURIComponent(await p.evaluate(() => window.__u)));
const rate = () => new Promise((done) => { let n = 0; const s = performance.now(); const f = () => (n++, performance.now() - s < 2000 ? requestAnimationFrame(f) : done(Math.round(n / 2))); f(); });
await p.evaluate(() => scrollTo(0, 0));
await p.waitForTimeout(900);
ok('3D runs in a worker', p.workers().length === 1);
const fps = p.workers()[0] ? await p.workers()[0].evaluate(rate) : 0;
ok('3D frame rate', fps > 50, `${fps} fps`);
const pageFps = await p.evaluate(rate);
ok('page frame rate beside it', pageFps > 50, `${pageFps} fps`);

const m = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await m.click('.bar-toggle');
await m.waitForTimeout(400);
await m.screenshot({ path: process.argv[3] + '/menu.png' });
await m.click('header nav a[href="#nails"]');
await m.waitForTimeout(2000);
ok('mobile menu link', Math.abs(await top(m, 'nails')) <= 1 && !(await m.isVisible('header nav')));
const small = await m.evaluate(() => [...document.querySelectorAll('a,button,input,select')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height < 36).map((e) => e.textContent.slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height)));
ok('touch targets', !small.length, small.join(', '));

const r = await open({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
await r.waitForSelector('.ritual-canvas[data-ready="true"]', { timeout: 30000 });
ok('reduced motion: plain images, no ripple canvas', (await r.locator('.ripple canvas').count()) === 0);
const g = await b.newContext({ viewport: { width: 1280, height: 800 } });
await g.addInitScript(() => { delete HTMLCanvasElement.prototype.transferControlToOffscreen; });
const q = await g.newPage();
q.on('pageerror', (e) => errs.push('fallback: ' + e.message));
await q.goto(base);
await q.waitForSelector('.ritual-canvas[data-ready="true"]', { timeout: 30000 });
ok('without worker canvas support the bowl runs on the page', q.workers().length === 0);
const b2 = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu', '--disable-software-rasterizer'] });
const n = await b2.newPage({ viewport: { width: 1280, height: 800 } });
n.on('pageerror', (e) => errs.push('no WebGL: ' + e.message));
await n.goto(base);
await n.waitForTimeout(2500);
ok('no WebGL: still image shown', await n.evaluate(() => { const i = document.querySelector('.ritual-canvas img'); return i.complete && i.naturalWidth > 0 && !document.querySelector('.ritual-canvas canvas') && !document.createElement('canvas').getContext('webgl'); }));
await b2.close();
ok('no page errors', !errs.length, [...new Set(errs)].join(' | '));
await b.close();
