// node scripts/shots.mjs <outDir> <WxH> [ids,comma,separated] [baseUrl]
import { chromium } from 'playwright';
const [out, size, ids = 'home,breathe,massages,facials,nails,hair,about,products,visit', base = 'http://localhost:4310'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const touch = width < 900;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
p.on('response', (r) => r.status() >= 400 && console.log(r.status(), r.url()));
await p.goto(base, { waitUntil: 'load' });
await p.waitForSelector('.ritual-canvas[data-ready="true"]', { timeout: 30000 }).catch(() => console.log('3D not ready'));
await p.waitForTimeout(1200);
for (const id of ids.split(',')) {
  await p.evaluate((i) => {
    const e = document.getElementById(i);
    scrollTo(0, e.getBoundingClientRect().top + scrollY - document.querySelector('header').offsetHeight);
  }, id);
  await p.waitForTimeout(2300);
  const r = await p.evaluate((i) => {
    const s = document.getElementById(i);
    const nav = document.querySelector('header').offsetHeight;
    const box = s.getBoundingClientRect();
    const bad = [];
    if (s.classList.contains('screen'))
      for (const e of s.querySelectorAll('h2,h3,p,a,button,li,input,select,img,figcaption,table')) {
        if (e.closest('.sr') || e.closest('.ripple') || e.closest('.panels') || e.matches('.shot,.door img')) continue;
        const q = e.getBoundingClientRect();
        if (q.width && (q.bottom > box.bottom + 1 || q.top < box.top - 1 || q.right > innerWidth + 1 || q.left < -1)) bad.push(`${e.tagName}.${e.className} ${Math.round(q.top - box.top)}-${Math.round(q.bottom - box.top)}/${Math.round(box.height)} x${Math.round(q.left)}-${Math.round(q.right)}`);
      }
    // Panels slide under each other by design: what must stay visible is every name and the open description
    const panels = [...s.querySelectorAll('.panel')];
    panels.forEach((el, n) => {
      const next = panels[n + 1]?.getBoundingClientRect();
      const tall = innerWidth < 900;
      const frame = el.parentElement.getBoundingClientRect();
      const right = !tall && next ? next.left : frame.right;
      const bottom = tall && next ? next.top : frame.bottom;
      for (const t of [el.querySelector('strong'), el.dataset.open === 'true' && el.querySelector('.panel-text')].filter(Boolean)) {
        const g = document.createRange();
        g.selectNodeContents(t);
        const q = g.getBoundingClientRect();
        if (q.right > right + 1 || q.bottom > bottom + 1) bad.push('hidden: ' + t.textContent.slice(0, 24));
      }
    });
    return { top: Math.round(box.top - nav), h: Math.round(box.height), want: innerHeight - nav, overflowX: document.documentElement.scrollWidth - innerWidth, bad: bad.slice(0, 5) };
  }, id);
  console.log(id, JSON.stringify(r));
  await p.screenshot({ path: `${out}/${width}-${id}.png` });
}
await b.close();
