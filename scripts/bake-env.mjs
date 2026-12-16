// Bakes the bowl's reflections (the room photo plus studio light cards, pre-blurred for every
// roughness) into public/img/env-sharp.webp and env-soft.webp, so visitors' GPUs never have to compute them.
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import sharp from 'sharp';
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
p.on('pageerror', (e) => console.log(e.message));
await p.route('http://bake.local/**', async (r) => {
  const f = new URL(r.request().url()).pathname;
  if (f === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
  const body = await readFile(f === '/env.webp' ? 'scripts/env-source.webp' : `node_modules/three/build${f}`);
  return r.fulfill({ contentType: f.endsWith('.js') ? 'text/javascript' : 'image/webp', body });
});
await p.goto('http://bake.local/');
const out = await p.evaluate(async () => {
  const THREE = await import('http://bake.local/three.module.js');
  const renderer = new THREE.WebGLRenderer();
  const photo = await new THREE.TextureLoader().loadAsync('/env.webp');
  photo.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Scene();
  const add = (g, m, at) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(...at);
    o.lookAt(0, 0, 0);
    s.add(o);
  };
  add(new THREE.SphereGeometry(20, 40, 20), new THREE.MeshBasicMaterial({ map: photo, color: '#d8d0c8', side: THREE.BackSide }), [0, 0, 0.001]);
  const card = (w, h, c, k, at) => add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }), at);
  card(7, 12, '#fff1dc', 7, [-13, 7, 6]);
  card(20, 14, '#fff6ea', 2.3, [0, 16, -3]);
  card(2.4, 10, '#ffd9a0', 5, [13, 4, 5]);
  card(30, 8, '#d9c6a6', 1.25, [0, -12, 9]);
  const rt = new THREE.PMREMGenerator(renderer).fromScene(s, 0.015);
  // A strip per blur level, six cube faces side by side. Loaded cube maps are read mirrored on X,
  // so the X faces swap and every face is flipped left to right here.
  const gl = renderer.getContext();
  const tex = renderer.properties.get(rt.texture).__webglTexture;
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  const levels = [];
  for (let l = 0; l < rt.texture.mipmaps.length; l++) {
    const n = rt.width >> l;
    const px = new Array(n * 6 * n * 3);
    for (let face = 0; face < 6; face++) {
      const raw = new Float32Array(n * n * 4);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, tex, l);
      gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, raw);
      if (gl.getError()) throw new Error('Could not read level ' + l);
      const to = [1, 0, 2, 3, 4, 5][face];
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++)
          for (let c = 0; c < 3; c++) {
            // Linear light 0..8 stored as its square root, which keeps the shadows precise in 8 bits
            const v = raw[(y * n + x) * 4 + c];
            px[(y * n * 6 + to * n + (n - 1 - x)) * 3 + c] = Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v) / 8)));
          }
    }
    levels.push({ n, px });
  }
  return levels;
});
await b.close();
// Sharp levels compress well; the small soft ones set the overall light, so they stay exact
const strip = async (list, file, opts) => {
  const w = list[0].n * 6;
  const h = list.reduce((t, l) => t + l.n, 0);
  let top = 0;
  const parts = list.map((l) => {
    const part = { input: Buffer.from(l.px), raw: { width: l.n * 6, height: l.n, channels: 3 }, left: 0, top };
    top += l.n;
    return part;
  });
  const info = await sharp({ create: { width: w, height: h, channels: 3, background: '#000' } }).composite(parts).webp(opts).toFile(file);
  console.log(file, w, h, (info.size / 1024).toFixed(1) + 'KB');
};
await strip(out.slice(0, 3), 'public/img/env-sharp.webp', { quality: 90, smartSubsample: true, effort: 6 });
await strip(out.slice(3), 'public/img/env-soft.webp', { lossless: true, effort: 6 });
