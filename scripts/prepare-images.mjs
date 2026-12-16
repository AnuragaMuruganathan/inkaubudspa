// Converts the original INKA photographs to right-sized local WebP. Usage: node scripts/prepare-images.mjs <folder-of-originals>
import sharp from 'sharp';
import path from 'node:path';
const src = process.argv[2];
const photo = [
  ['Untitled-design-18.png', 'massage-relaxation', 1200], ['EOSR0845-copie-scaled-e1690181588509.jpg', 'massage-on-point', 1200],
  ['EOSR0853.jpeg', 'massage-flow', 1200], ['Untitled-design-21.png', 'massage-four-hand', 1200], ['Untitled-design-22.png', 'massage-flower-bath', 1300],
  ['Untitled-design-13.png', 'facial-calming', 1100], ['Untitled-design-15.png', 'facial-detox', 1100], ['Untitled-design-16.png', 'facial-hydration', 1100], ['Untitled-design-17.png', 'facial-exosomes', 1100],
  ['Untitled-Design-10.png', 'nails-express', 1200], ['Untitled-Design-11.png', 'nails-luxury', 1200], ['Untitled-Design-9.png', 'nails-gentlemen', 1200],
  ['F-scaled.jpg', 'hair-davines', 1300], ['I-scaled.jpg', 'hair-olaplex', 1300], ['E-scaled.jpg', 'hair-wash', 1300], ['H-scaled.jpg', 'hair-dry', 1300],
  ['INKA-EDIT-EOSR5776-scaled.jpg', 'room-double', 1500], ['EOSR5744-scaled.jpg', 'room-single', 1100], ['EOSR0974.jpg', 'reception', 1100],
  ['INKA-24-07-2023-INKA-HD-EOSR1166-scaled.jpg', 'brand-sensatia', 760], ['skeyndor-standing-products-1-scaled.jpeg', 'brand-skeyndor', 760], ['Nail--scaled.jpeg', 'brand-opi', 760], ['IMG_5204.png', 'brand-hair', 760],
  ['INKA-HD-EOSR5879-scaled.jpeg', 'lounge', 1400],
];
for (const [f, n, w] of photo) {
  const i = await sharp(path.join(src, f)).rotate().flatten({ background: '#8c7f70' }).resize({ width: w, withoutEnlargement: true }).webp({ quality: 74, effort: 6 }).toFile(`public/img/${n}.webp`);
  console.log(n, i.width, i.height, Math.round(i.size / 1024) + 'KB');
}
// 2:1 room photo used only as the reflection environment for the 3D brass
await sharp(path.join(src, 'INKA-EDIT-EOSR5776-scaled.jpg')).resize(1024, 512, { fit: 'cover' }).webp({ quality: 70 }).toFile('scripts/env-source.webp');
// Logos: original artwork, trimmed. Ink versions keep the original alpha shape and change only the fill.
const tint = async (f, out, h, hex) => {
  const t = await sharp(path.join(src, f)).ensureAlpha().trim().resize({ height: h }).png().toBuffer();
  let img = sharp(t);
  if (hex) {
    const { width, height } = await sharp(t).metadata();
    const a = await sharp(t).extractChannel('alpha').raw().toBuffer();
    img = sharp({ create: { width, height, channels: 3, background: hex } }).joinChannel(a, { raw: { width, height, channels: 1 } });
  }
  const i = await img.webp({ quality: 90, alphaQuality: 100 }).toFile(`public/brand/${out}.webp`);
  console.log(out, i.width, i.height, Math.round(i.size / 1024) + 'KB');
};
const ink = '#0b3440', pl = '#efebe3';
await tint('Inka-white_logo_logo.png', 'inka-ink', 120, ink);
await tint('INKA_Spa-White.png', 'inka-spa-ink', 420, ink);
await tint('INKA-MASSAGE-LOGO.png', 'lockup-massages', 300, pl);
await tint('INKA-FACIAL-LOGO.png', 'lockup-facials', 300, ink);
await tint('INKA-LOGO-NAILS.png', 'lockup-nails', 300, ink);
await tint('INKA_Hair_White-1.png', 'lockup-hair', 300, pl);
await tint('INKA-ABOUTUS.png', 'lockup-about', 300, ink);
await tint('logo-e1689739402397.png', 'sensatia', 130, ink);
await tint('log.png', 'skeyndor', 130, ink);
await tint('opi-logo-vector.png', 'opi', 130, ink);
// The Davines and Olaplex marks share one file: split it at the gap
const d = await sharp(path.join(src, 'Inka_Vendors_Logo-1.png')).ensureAlpha().trim().png().toBuffer();
const m = await sharp(d).metadata();
const cut = Math.round(m.width * 0.52);
for (const [n, l, w] of [['davines', 0, cut], ['olaplex', cut, m.width - cut]]) {
  const p = await sharp(d).extract({ left: l, top: 0, width: w, height: m.height }).png().toBuffer();
  const i = await sharp(p).trim().resize({ height: 130 }).webp({ quality: 90 }).toFile(`public/brand/${n}.webp`);
  console.log(n, i.width, i.height);
}
await sharp(path.join(src, 'INKA-ICON-WEB.jpg')).resize(192, 192).png().toFile('app/icon.png');
await sharp(path.join(src, 'EOSR4265-scaled.jpg')).resize(1200, 630, { fit: 'cover', position: 'centre' }).jpeg({ quality: 80 }).toFile('public/img/og.jpg');
