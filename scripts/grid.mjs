// node scripts/grid.mjs <out.jpg> <cols> <width> files...
import sharp from 'sharp';
const [out, c, w, ...f] = process.argv.slice(2);
const C = +c, W = +w;
const t = await Promise.all(f.map((x) => sharp(x).resize({ width: W }).png().toBuffer({ resolveWithObject: true })));
const H = Math.max(...t.map((x) => x.info.height));
await sharp({ create: { width: C * (W + 10), height: Math.ceil(t.length / C) * (H + 10), channels: 3, background: '#f0f' } })
  .composite(t.map((x, i) => ({ input: x.data, left: (i % C) * (W + 10), top: ((i / C) | 0) * (H + 10) }))).jpeg({ quality: 82 }).toFile(out);
