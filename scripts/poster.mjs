// Captures the still images shown before (or instead of) the live 3D scene. Needs a running server.
import { chromium } from 'playwright';
import sharp from 'sharp';
const base = process.argv[2] ?? 'http://localhost:4310';
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
for (const [name, width, height] of [['bowl-wide', 1600, 900], ['bowl-tall', 820, 1500]]) {
  const p = await b.newPage({ viewport: { width, height } });
  await p.goto(base);
  await p.waitForSelector('.ritual-canvas[data-ready="true"]', { timeout: 30000 });
  await p.addStyleTag({ content: '.ritual-copy{display:none!important}' });
  await p.waitForTimeout(900);
  const png = await p.locator('.ritual-canvas').screenshot();
  const i = await sharp(png).webp({ quality: 70 }).toFile(`public/img/${name}.webp`);
  console.log(name, i.width, i.height, Math.round(i.size / 1024) + 'KB');
  await p.close();
}
await b.close();
