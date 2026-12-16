import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * INKA's brass flower foot bath, modelled on the real one in the spa's photographs:
 * satin shell with turned ridges, hammered interior, daisies and bougainvillea on water.
 */

const WATER_R = 1.2;
const WATER_Y = 0.5;
const GRID = 72;

export type BowlOptions = {
  width: number;
  height: number;
  dpr: number;
  still: boolean;
  /** Folder holding the baked reflections, see scripts/bake-env.mjs */
  envBase: string;
  onReady: () => void;
  onBreath: (inhale: boolean) => void;
};

export type BowlScene = {
  setProgress: (p: number) => void;
  setVisible: (v: boolean) => void;
  resize: (w: number, h: number) => void;
  /** Pointer position over the canvas, each axis from -1 to 1 */
  pointer: (x: number, y: number, down: boolean) => void;
  dispose: () => void;
};

// ---------- deterministic randomness, so the composition is the same on every load ----------
const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

const canvas = (w: number, h: number) => {
  // Off-screen canvases also work inside the worker that normally runs this scene
  const c = (typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h)) as OffscreenCanvas;
  // These are painted once and then copied to the GPU, so ordinary memory is the quicker home for them
  return [c, c.getContext('2d', { willReadFrequently: true })!] as const;
};

type Ctx = OffscreenCanvasRenderingContext2D;

const texture = (c: OffscreenCanvas, repeat?: [number, number], srgb = false) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(...repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

// Rows of small overlapping hammer strikes, as on the inside of the real bowl
function hammeredBump(x: Ctx) {
  x.fillStyle = '#777';
  x.fillRect(0, 0, 1024, 256);
  const r = rng(4);
  const rows = 12;
  const h = 256 / rows;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < 44; i++) {
      const w = 1024 / 44;
      const px = i * w + (j % 2) * w * 0.5 + (r() - 0.5) * 4;
      const g = x.createRadialGradient(px + w / 2, j * h + h / 2, 1, px + w / 2, j * h + h / 2, w * 0.62);
      const l = 130 + r() * 60;
      g.addColorStop(0, `rgb(${l},${l},${l})`);
      g.addColorStop(0.75, '#808080');
      g.addColorStop(1, '#2c2c2c');
      x.fillStyle = g;
      x.fillRect(px + 1, j * h + 1, w - 2, h - 2);
    }
  }
}

// The same hammer marks seen from above, struck in rings from the centre of the floor outward
function hammeredFloor(x: Ctx) {
  const S = 1024;
  x.fillStyle = '#808080';
  x.fillRect(0, 0, S, S);
  const r = rng(31);
  for (let R = 6; R < S * 0.7; R += 17) {
    const n = Math.max(5, Math.round((R * Math.PI * 2) / 24));
    for (let i = 0; i < n; i++) {
      const a = ((i + r() * 0.5) / n) * Math.PI * 2 + R;
      const px = S / 2 + Math.cos(a) * R;
      const py = S / 2 + Math.sin(a) * R;
      const g = x.createRadialGradient(px, py, 1, px, py, 14);
      const l = 60 + r() * 50;
      g.addColorStop(0, `rgba(${l},${l},${l},.9)`);
      g.addColorStop(0.8, 'rgba(150,150,150,.5)');
      g.addColorStop(1, 'rgba(150,150,150,0)');
      x.fillStyle = g;
      x.fillRect(px - 14, py - 14, 28, 28);
    }
  }
}

// Fine horizontal brush lines with darker patina patches
const brushed = (base: number, spread: number, seed: number) => (x: Ctx) => {
  const r = rng(seed);
  x.fillStyle = `rgb(${base},${base},${base})`;
  x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 1500; i++) {
    const l = base + (r() - 0.5) * spread;
    x.fillStyle = `rgba(${l},${l},${l},.35)`;
    const px = r() * 1024;
    const py = r() * 512;
    const w = 120 + r() * 600;
    x.fillRect(px, py, w, 1);
    x.fillRect(px - 1024, py, w, 1);
  }
  for (let i = 0; i < 70; i++) {
    const px = r() * 1024;
    const py = r() * 512;
    const s = 30 + r() * 120;
    const l = r() > 0.5 ? 255 : 0;
    const o = 0.05 + r() * 0.09;
    // Drawn at both edges so the pattern wraps round the bowl without a seam
    for (const qx of [px, px - 1024, px + 1024]) {
      const g = x.createRadialGradient(qx, py, 0, qx, py, s);
      g.addColorStop(0, `rgba(${l},${l},${l},${o})`);
      g.addColorStop(1, `rgba(${l},${l},${l},0)`);
      x.fillStyle = g;
      x.fillRect(qx - s, py - s, s * 2, s * 2);
    }
  }
};

function plaster(x: Ctx) {
  const r = rng(11);
  x.fillStyle = '#d3cbbe';
  x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 520; i++) {
    const px = r() * 1024;
    const py = r() * 1024;
    const s = 20 + r() * 110;
    const g = x.createRadialGradient(px, py, 0, px, py, s);
    const l = r() > 0.5 ? '255,250,240' : '120,104,86';
    g.addColorStop(0, `rgba(${l},${0.012 + r() * 0.024})`);
    g.addColorStop(1, `rgba(${l},0)`);
    x.fillStyle = g;
    x.fillRect(px - s, py - s, s * 2, s * 2);
  }
  for (let i = 0; i < 5000; i++) {
    x.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '90,76,60'},${r() * 0.06})`;
    x.fillRect(r() * 1024, r() * 1024, 1 + r() * 2, 1 + r() * 2);
  }
}

// Coiled seagrass mat: each ring is a rope of slanted strands
const MAT = 1536;
function mat(x: Ctx, y: Ctx) {
  const S = MAT;
  const r = rng(23);
  x.fillStyle = '#6f5836';
  x.fillRect(0, 0, S, S);
  y.fillStyle = '#000';
  y.fillRect(0, 0, S, S);
  const glow = y.createRadialGradient(0, 0, 1, 0, 0, 11);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(1, '#222');
  const step = 20;
  for (let R = S / 2 - 14; R > 8; R -= step) {
    const n = Math.max(6, Math.round((R * Math.PI * 2) / 13));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      for (const [ctx, isBump] of [[x, false], [y, true]] as const) {
        ctx.save();
        ctx.translate(S / 2 + Math.cos(a) * R, S / 2 + Math.sin(a) * R);
        ctx.rotate(a + 0.95);
        if (isBump) {
          ctx.fillStyle = glow;
        } else {
          const l = 0.72 + r() * 0.42;
          ctx.fillStyle = `rgb(${188 * l},${156 * l},${104 * l})`;
        }
        ctx.beginPath();
        ctx.ellipse(0, 0, 13, 5.2, 0, 0, 7);
        ctx.fill();
        if (!isBump) {
          ctx.strokeStyle = 'rgba(70,48,20,.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-9, -1);
          ctx.lineTo(9, 1);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }
}

// ---------- baked reflections ----------
const ENV_LEVELS = [256, 128, 64, 32, 16, 8];

async function loadEnv(base: string) {
  const pixels = async (file: string) => {
    const res = await fetch(base + file);
    if (!res.ok) throw new Error(file);
    const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const [, x] = canvas(bmp.width, bmp.height);
    x.drawImage(bmp, 0, 0);
    bmp.close();
    return x;
  };
  const [sharp, soft] = await Promise.all([pixels('env-sharp.webp'), pixels('env-soft.webp')]);
  // The files hold the square root of linear light from 0 to 8
  const light = Uint16Array.from({ length: 256 }, (_, i) => THREE.DataUtils.toHalfFloat((i / 255) ** 2 * 8));
  const one = THREE.DataUtils.toHalfFloat(1);
  let top = 0;
  return ENV_LEVELS.map((n, l) => {
    if (l === 3) top = 0;
    const strip = (l < 3 ? sharp : soft).getImageData(0, top, n * 6, n).data;
    top += n;
    return Array.from({ length: 6 }, (_, face) => {
      const out = new Uint16Array(n * n * 4);
      for (let y = 0, o = 0; y < n; y++)
        for (let x = 0, i = (y * 6 + face) * n * 4; x < n; x++, i += 4, o += 4) {
          out[o] = light[strip[i]];
          out[o + 1] = light[strip[i + 1]];
          out[o + 2] = light[strip[i + 2]];
          out[o + 3] = one;
        }
      return out;
    });
  });
}

// ---------- flowers ----------
type PetalOpts = { len: number; width: number; lift: number; curl: number; cup: number; tip?: number; c0: string; c1: string };

function petal({ len, width, lift, curl, cup, tip = 0.5, c0, c1 }: PetalOpts) {
  const g = new THREE.PlaneGeometry(1, 1, width > 0.08 ? 8 : 4, width > 0.08 ? 12 : 8);
  const p = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(p.count * 3);
  const a = new THREE.Color(c0);
  const b = new THREE.Color(c1);
  const m = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const v = p.getY(i) + 0.5;
    // Outline: narrow base, widest at `tip`, rounded end
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(v, Math.log(0.5) / Math.log(tip)) * 0.94 + 0.04)), 0.62);
    const vein = width > 0.08 ? Math.sin(u * 9) * 0.006 * v + Math.sin(v * 8 + u * 3) * 0.005 : -Math.abs(Math.sin(u * 3.1)) * 0.004;
    const y = Math.sin(v * lift) * len * 0.5 - curl * v * v * len + cup * u * u * w * 0.6 + vein;
    p.setXYZ(i, v * len, y, u * w * 0.5);
    m.copy(a).lerp(b, Math.min(1, v * 1.5));
    col.set([m.r, m.g, m.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function ring(n: number, o: PetalOpts, r0: number, y0: number, seed: number, phase = 0) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const s = 0.9 + r() * 0.2;
    const g = petal({ ...o, len: o.len * s, lift: o.lift * (0.85 + r() * 0.3) });
    g.translate(r0, y0 + r() * 0.004, 0);
    g.rotateX((r() - 0.5) * 0.25);
    g.rotateY(((i + phase + (r() - 0.5) * 0.35) / n) * Math.PI * 2);
    return g;
  });
}

function dome(radius: number, color: string) {
  const g = new THREE.SphereGeometry(radius, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(1, 0.62, 1);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const r = rng(8);
  for (let i = 0; i < n; i++) {
    const l = 0.75 + r() * 0.35;
    col.set([c.r * l, c.g * l, c.b * l], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

const daisy = (c0: string, c1: string, centre: string) => {
  const o: PetalOpts = { len: 0.145, width: 0.044, lift: 0.85, curl: 0.2, cup: 0.5, tip: 0.66, c0, c1 };
  const g = mergeGeometries([
    ...ring(19, o, 0.02, 0.012, 3),
    ...ring(15, { ...o, len: 0.112, lift: 1.6 }, 0.017, 0.022, 5, 0.5),
    ...ring(10, { ...o, len: 0.072, width: 0.034, lift: 2 }, 0.012, 0.03, 7, 0.2),
    dome(0.028, centre).translate(0, 0.026, 0),
  ]);
  return g!;
};

// Bougainvillea: three papery bracts round a tiny pale flower
const bougainvillea = (c0: string, c1: string) =>
  mergeGeometries([
    ...ring(3, { len: 0.175, width: 0.16, lift: 1.05, curl: 0.24, cup: 0.42, tip: 0.5, c0, c1 }, 0.004, 0.014, 13),
    ...ring(3, { len: 0.11, width: 0.1, lift: 1.5, curl: 0.2, cup: 0.7, tip: 0.5, c0, c1 }, 0.004, 0.02, 17, 0.5),
    dome(0.012, '#fff2cf').translate(0, 0.04, 0),
  ])!;

const loosePetal = (c0: string, c1: string) =>
  petal({ len: 0.15, width: 0.11, lift: 0.9, curl: 0.3, cup: 0.55, tip: 0.58, c0, c1 }).translate(-0.07, 0.012, 0);

// ---------- scene ----------
export function createBowlScene(target: HTMLCanvasElement | OffscreenCanvas, opts: BowlOptions): BowlScene {
  let { width, height } = opts;
  const reflections = loadEnv(opts.envBase);
  reflections.catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas: target, antialias: true });
  const small = () => width < 800;
  renderer.setPixelRatio(Math.min(opts.dpr, small() ? 1.6 : 1.75));
  // Reading shader logs blocks the page until the driver has finished linking
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cfc7ba');
  const camera = new THREE.PerspectiveCamera(27, 1, 0.5, 40);
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(o: T) => (trash.push(o), o);

  // Room + seamless plaster sweep
  // Canvases are created empty and painted further down, while the GPU driver is busy compiling
  const painting: (() => void)[] = [];
  const painted = (w: number, h: number, paint: (x: Ctx) => void, repeat?: [number, number], srgb = false) => {
    const [c, x] = canvas(w, h);
    painting.push(() => paint(x));
    return keep(texture(c, repeat, srgb));
  };
  // Plain white fills the map slots a material does not need. With the same slots filled, wall, mat and
  // brass all share one shader, which is far quicker to start than five
  const white = keep(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1));
  white.needsUpdate = true;
  const surface = (o: THREE.MeshStandardMaterialParameters) =>
    keep(new THREE.MeshStandardMaterial({ map: white, bumpMap: white, roughnessMap: white, side: THREE.DoubleSide, ...o }));
  const plasterMap = painted(1024, 1024, plaster, [3, 3], true);
  const sweep: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * (Math.PI / 2);
    sweep.push(new THREE.Vector2(3.4 + Math.sin(a) * 1.8, 1.8 - Math.cos(a) * 1.8));
  }
  const profile = [new THREE.Vector2(-9, 0), ...sweep, new THREE.Vector2(5.2, 12)];
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let run = 0;
  profile.forEach((v, i) => {
    if (i) run += v.distanceTo(profile[i - 1]);
    for (const [k, X] of [-16, 16].entries()) {
      pos.push(X, v.y, -v.x);
      uv.push((k * 32) / 12, run / 12);
    }
    if (i) {
      const n = i * 2;
      idx.push(n - 2, n - 1, n, n - 1, n + 1, n);
    }
  });
  const wallGeo = keep(new THREE.BufferGeometry());
  wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  wallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  wallGeo.setIndex(idx);
  wallGeo.computeVertexNormals();
  const wall = new THREE.Mesh(
    wallGeo,
    surface({ map: plasterMap, bumpMap: plasterMap, bumpScale: 1.2, roughness: 0.94, envMapIntensity: 0.72 }),
  );
  wall.receiveShadow = true;
  scene.add(wall);

  // Mat
  const [mc, mcx] = canvas(MAT, MAT);
  const [mb, mbx] = canvas(MAT, MAT);
  painting.push(() => mat(mcx, mbx));
  const matTop = surface({ map: keep(texture(mc, undefined, true)), bumpMap: keep(texture(mb)), bumpScale: 7, roughness: 0.9, envMapIntensity: 0.7 });
  const matMesh = new THREE.Mesh(keep(new THREE.CylinderGeometry(1.8, 1.82, 0.05, 128)), [surface({ color: '#7d6440', roughness: 1 }), matTop, matTop]);
  matMesh.position.y = 0.03;
  matMesh.receiveShadow = matMesh.castShadow = true;
  scene.add(matMesh);

  // Brass
  const bowl = new THREE.Group();
  bowl.position.y = 0.06;
  scene.add(bowl);
  const roughMap = painted(1024, 512, brushed(176, 80, 2), [2, 1]);
  const tone = painted(1024, 512, brushed(205, 60, 9), [2, 1], true);
  const brassOut = surface({ color: '#a38a62', metalness: 1, roughness: 0.5, roughnessMap: roughMap, map: tone, bumpMap: roughMap, bumpScale: 0.25, envMapIntensity: 1.25 });
  const brassIn = surface({ color: '#a5864e', metalness: 1, roughness: 0.4, bumpMap: painted(1024, 256, hammeredBump, [4, 1.3]), bumpScale: 3.2, map: tone, envMapIntensity: 1.2 });
  const V = (x: number, y: number) => new THREE.Vector2(x, y);
  const smooth = (pts: THREE.Vector2[], n: number) => new THREE.SplineCurve(pts).getPoints(n);
  const groove = (r: number, y: number) => [V(r, y), V(r - 0.016, y + 0.012), V(r - 0.016, y + 0.02), V(r + 0.004, y + 0.032)];
  const outer = [
    V(0.001, 0),
    ...smooth([V(0.86, 0), V(1.12, 0.05), V(1.31, 0.2), V(1.385, 0.4), V(1.37, 0.56)], 30),
    ...groove(1.362, 0.585),
    ...groove(1.342, 0.66),
    ...smooth([V(1.32, 0.71), V(1.285, 0.77), V(1.278, 0.81)], 8),
    ...groove(1.282, 0.82),
    ...smooth([V(1.29, 0.86), V(1.33, 0.895), V(1.44, 0.925), V(1.455, 0.94), V(1.445, 0.955)], 12),
    ...smooth([V(1.4, 0.957), V(1.28, 0.938), V(1.238, 0.915)], 8),
  ];
  const inner = [
    ...smooth([V(1.238, 0.915), V(1.222, 0.88), V(1.22, 0.83)], 8),
    ...groove(1.222, 0.8).map((v) => V(v.x + 0.01, v.y - 0.03)),
    ...smooth([V(1.23, 0.75), V(1.29, 0.6), V(1.315, 0.42), V(1.25, 0.2), V(1.16, 0.12)], 24),
  ];
  const floorGeo = new THREE.LatheGeometry(smooth([V(1.17, 0.125), V(1.02, 0.075), V(0.5, 0.05), V(0.001, 0.05)], 14), 96);
  const fp = floorGeo.attributes.position;
  const fuv = floorGeo.attributes.uv;
  for (let i = 0; i < fp.count; i++) fuv.setXY(i, fp.getX(i) / 2.4 + 0.5, fp.getZ(i) / 2.4 + 0.5);
  const floor = new THREE.Mesh(keep(floorGeo), keep(brassIn.clone()));
  floor.material.bumpMap = painted(1024, 1024, hammeredFloor);
  floor.material.bumpScale = 5;
  floor.receiveShadow = true;
  bowl.add(floor);
  for (const [pts, m] of [[outer, brassOut], [inner, brassIn]] as const) {
    const mesh = new THREE.Mesh(keep(new THREE.LatheGeometry(pts as THREE.Vector2[], 144)), m);
    mesh.castShadow = mesh.receiveShadow = true;
    bowl.add(mesh);
  }
  const handleGeo = keep(new THREE.TorusGeometry(0.21, 0.034, 14, 40, Math.PI));
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(handleGeo, brassOut);
    h.position.set(s * 1.36, 0.79, 0);
    h.rotation.set(Math.PI / 2 - 0.16, 0, (-s * Math.PI) / 2);
    h.scale.set(1.15, 1.1, 1);
    h.castShadow = true;
    bowl.add(h);
  }
  bowl.rotation.y = 0.35;

  // Water: a small wave simulation on a grid, clipped to the bowl
  const N = GRID;
  const cell = (WATER_R * 2.16) / (N - 1);
  const half = (WATER_R * 2.16) / 2;
  let h0 = new Float32Array(N * N);
  let h1 = new Float32Array(N * N);
  const inside = new Uint8Array(N * N);
  const wgeo = keep(new THREE.BufferGeometry());
  const wpos = new Float32Array(N * N * 3);
  const wnor = new Float32Array(N * N * 3);
  const wi: number[] = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      const x = i * cell - half;
      const z = j * cell - half;
      inside[k] = Math.hypot(x, z) < WATER_R * 1.06 ? 1 : 0;
      wpos.set([x, 0, z], k * 3);
      wnor[k * 3 + 1] = 1;
      if (i < N - 1 && j < N - 1 && Math.hypot(x + cell / 2, z + cell / 2) < WATER_R * 1.06) wi.push(k, k + N, k + 1, k + 1, k + N, k + N + 1);
    }
  const pa = new THREE.BufferAttribute(wpos, 3).setUsage(THREE.DynamicDrawUsage);
  const na = new THREE.BufferAttribute(wnor, 3).setUsage(THREE.DynamicDrawUsage);
  wgeo.setAttribute('position', pa);
  wgeo.setAttribute('normal', na);
  wgeo.setIndex(wi);
  const waterMat = keep(new THREE.MeshStandardMaterial({ color: '#12231f', roughness: 0.045, metalness: 0, transparent: true, opacity: 1, envMapIntensity: 1.5, depthWrite: false }));
  waterMat.onBeforeCompile = (s) => {
    // Clear looking straight down, mirror-like at a glancing angle
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float fr = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
       diffuseColor.a = mix(0.46, 0.94, fr);
       #include <opaque_fragment>`,
    );
  };
  const water = new THREE.Mesh(wgeo, waterMat);
  water.position.y = WATER_Y + 0.06;
  water.receiveShadow = true;
  scene.add(water);

  const at = (x: number, z: number) => {
    const i = Math.round((x + half) / cell);
    const j = Math.round((z + half) / cell);
    return i < 1 || j < 1 || i > N - 2 || j > N - 2 ? -1 : j * N + i;
  };
  const drop = (x: number, z: number, amp: number, rad: number) => {
    const n = Math.ceil(rad / cell) + 1;
    const c = at(x, z);
    if (c < 0) return;
    for (let b = -n; b <= n; b++)
      for (let a = -n; a <= n; a++) {
        const k = c + b * N + a;
        if (k < 0 || k >= N * N || !inside[k]) continue;
        const d = (Math.hypot(a, b) * cell) / rad;
        if (d < 1) h1[k] += amp * (0.5 + 0.5 * Math.cos(d * Math.PI));
      }
  };
  const stepWater = () => {
    for (let k = N; k < N * N - N; k++) {
      if (!inside[k]) continue;
      const l = inside[k - 1] ? h1[k - 1] : h1[k];
      const r = inside[k + 1] ? h1[k + 1] : h1[k];
      const u = inside[k - N] ? h1[k - N] : h1[k];
      const d = inside[k + N] ? h1[k + N] : h1[k];
      h0[k] = (h1[k] * 2 - h0[k] + (l + r + u + d - 4 * h1[k]) * 0.24) * 0.986;
    }
    [h0, h1] = [h1, h0];
  };
  const uploadWater = () => {
    for (let k = N + 1; k < N * N - N - 1; k++) {
      if (!inside[k]) continue;
      wpos[k * 3 + 1] = h1[k];
      const dx = (h1[k - 1] - h1[k + 1]) / (2 * cell);
      const dz = (h1[k - N] - h1[k + N]) / (2 * cell);
      const l = 1 / Math.sqrt(dx * dx + dz * dz + 1);
      wnor[k * 3] = dx * l;
      wnor[k * 3 + 1] = l;
      wnor[k * 3 + 2] = dz * l;
    }
    pa.needsUpdate = na.needsUpdate = true;
  };

  // Flowers
  const petalMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, envMapIntensity: 0.95 }));
  petalMat.onBeforeCompile = (m) => {
    // Light passing through thin petals
    m.fragmentShader = m.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.16;');
  };
  const kinds: [THREE.BufferGeometry, number, number][] = [
    [daisy('#efe9c4', '#fffdf4', '#e0a21c'), 12, 0.155],
    [daisy('#e59a00', '#ffd00f', '#c97a00'), 9, 0.15],
    [bougainvillea('#f08aa6', '#d3104f'), 9, 0.15],
    [bougainvillea('#a03bb4', '#5c0f8f'), 5, 0.145],
    [loosePetal('#f7a3ab', '#e8304f'), 12, 0.085],
    [loosePetal('#b8419f', '#7a1080'), 6, 0.085],
  ];
  type F = { mesh: THREE.InstancedMesh; i: number; x: number; z: number; vx: number; vz: number; a: number; w: number; s: number; r: number; y: number };
  const flowers: F[] = [];
  const fr = rng(77);
  for (const [g, n, r] of kinds) {
    keep(g);
    g.computeVertexNormals();
    const mesh = new THREE.InstancedMesh(g, petalMat, n);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    for (let i = 0; i < n; i++) {
      const a = fr() * Math.PI * 2;
      const d = Math.sqrt(fr()) * 1.12;
      const s = 0.88 + fr() * 0.42;
      flowers.push({ mesh, i, x: Math.cos(a) * d, z: Math.sin(a) * d, vx: 0, vz: 0, a: fr() * 7, w: (fr() - 0.5) * 0.1, s, r: r * s, y: 0 });
    }
  }
  const dummy = new THREE.Object3D();
  const nrm = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const qa = new THREE.Quaternion();
  const stepFlowers = (dt: number, breath: number, amount: number) => {
    for (let i = 0; i < flowers.length; i++) {
      const f = flowers[i];
      const d = Math.hypot(f.x, f.z) || 1e-3;
      // A slow swirl, plus the breath: gather on the inhale, open on the exhale
      f.vx += (-f.z * 0.016 - f.x * 0.11 + (f.x / d) * breath * 0.2 * amount) * dt;
      f.vz += (f.x * 0.016 - f.z * 0.11 + (f.z / d) * breath * 0.2 * amount) * dt;
      for (let j = i + 1; j < flowers.length; j++) {
        const g = flowers[j];
        const dx = g.x - f.x;
        const dz = g.z - f.z;
        const m = (f.r + g.r) * 0.96;
        const q = dx * dx + dz * dz;
        if (q < m * m && q > 1e-6) {
          const l = Math.sqrt(q);
          const p = ((m - l) / l) * Math.min(0.5, dt * 3.2);
          f.x -= dx * p * 0.5;
          f.z -= dz * p * 0.5;
          g.x += dx * p * 0.5;
          g.z += dz * p * 0.5;
        }
      }
      const lim = WATER_R - f.r * 0.8;
      if (d > lim) {
        f.vx -= (f.x / d) * (d - lim) * 7 * dt;
        f.vz -= (f.z / d) * (d - lim) * 7 * dt;
      }
      const k = at(f.x, f.z);
      if (k > 0) {
        f.vx += wnor[k * 3] * 0.4 * dt;
        f.vz += wnor[k * 3 + 2] * 0.4 * dt;
      }
      const damp = Math.exp(-1.3 * dt);
      f.vx *= damp;
      f.vz *= damp;
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      const e = Math.hypot(f.x, f.z) / (WATER_R + 0.04 - f.r * 0.9);
      if (e > 1) {
        f.x /= e;
        f.z /= e;
      }
      f.a += (f.w + (f.vx - f.vz) * 0.6) * dt;
    }
  };
  const placeFlowers = () => {
    for (const f of flowers) {
      const k = at(f.x, f.z);
      const y = k > 0 ? h1[k] : 0;
      f.y += (y - f.y) * 0.35;
      nrm.set(k > 0 ? wnor[k * 3] : 0, 1.6, k > 0 ? wnor[k * 3 + 2] : 0).normalize();
      dummy.quaternion.setFromAxisAngle(up, f.a);
      dummy.quaternion.premultiply(qa.setFromUnitVectors(up, nrm));
      dummy.position.set(f.x, WATER_Y + 0.056 + f.y, f.z);
      dummy.scale.setScalar(f.s);
      dummy.updateMatrix();
      f.mesh.setMatrixAt(f.i, dummy.matrix);
    }
    for (const c of scene.children) if ((c as THREE.InstancedMesh).isInstancedMesh) (c as THREE.InstancedMesh).instanceMatrix.needsUpdate = true;
  };

  // Light: late sun through a palm, plus the room's own photograph as reflections
  const [gc, gx] = canvas(320, 320);
  const [sc, sx] = canvas(320, 320);
  sx.filter = 'blur(1.1px)';
  const gobo = keep(new THREE.CanvasTexture(sc));
  gobo.colorSpace = THREE.SRGBColorSpace;
  gobo.minFilter = THREE.LinearFilter;
  gobo.generateMipmaps = false;
  const fronds = [
    { x: 60, y: 4, a: 1.05, l: 190, s: 1 },
    { x: 214, y: 0, a: 1.75, l: 150, s: 0.85 },
    { x: 6, y: 176, a: 0.2, l: 170, s: 0.95 },
    { x: 318, y: 150, a: 2.75, l: 130, s: 0.8 },
  ];
  const drawGobo = (t: number) => {
    gx.fillStyle = '#fff';
    gx.fillRect(0, 0, 320, 320);
    gx.strokeStyle = gx.fillStyle = 'rgb(112,104,98)';
    gx.lineCap = 'round';
    fronds.forEach((f, n) => {
      gx.save();
      gx.translate(f.x, f.y);
      gx.rotate(f.a + Math.sin(t * 0.55 + n * 1.7) * 0.045 + Math.sin(t * 0.23 + n) * 0.03);
      gx.lineWidth = 3;
      gx.beginPath();
      gx.moveTo(0, 0);
      gx.quadraticCurveTo(f.l * 0.5, 4, f.l, 26);
      gx.stroke();
      for (let i = 2; i < 15; i++) {
        const u = i / 15;
        const L = (0.35 + Math.sin(u * 2.7 + 0.25) * 0.75) * 78 * f.s;
        for (const s of [-1, 1]) {
          gx.save();
          gx.translate(u * f.l, u * u * 26);
          gx.rotate(s * (0.98 - u * 0.45) + Math.sin(t * 0.9 + i * 0.5 + n) * 0.03);
          gx.beginPath();
          gx.moveTo(0, 0);
          gx.quadraticCurveTo(L * 0.45, s * 1 - 5 * f.s, L, s * 7);
          gx.quadraticCurveTo(L * 0.45, s * 1 + 5 * f.s, 0, 0);
          gx.fill();
          gx.restore();
        }
      }
      gx.restore();
    });
    sx.drawImage(gc, 0, 0);
    gobo.needsUpdate = true;
  };
  drawGobo(0);

  const sun = new THREE.SpotLight('#ffe3bd', 470, 0, 0.62, 0.9, 2);
  sun.position.set(-6.2, 8.4, 4.4);
  sun.target.position.set(0.1, 0.2, -0.5);
  sun.map = gobo;
  sun.castShadow = true;
  sun.shadow.mapSize.set(small() ? 1024 : 2048, small() ? 1024 : 2048);
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 22;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 3.5;
  const rim = new THREE.DirectionalLight('#cfe0ea', 0.7);
  rim.position.set(5, 5, -3);
  scene.add(sun, sun.target, rim);

  // Reflections arrive pre-computed. The empty cube has its final shape, so shaders can compile before the pixels land
  const faces = Array.from({ length: 6 }, () => ({
    width: ENV_LEVELS[0],
    height: ENV_LEVELS[0],
    mipmaps: ENV_LEVELS.map((n) => ({ width: n, height: n, data: null as unknown as Uint16Array })),
  }));
  const env = keep(new THREE.CompressedCubeTexture(faces as never, THREE.RGBAFormat as never, THREE.HalfFloatType));
  env.colorSpace = THREE.LinearSRGBColorSpace;
  env.minFilter = THREE.LinearMipmapLinearFilter;
  env.magFilter = THREE.LinearFilter;
  (env as unknown as { isPMREMTexture: boolean }).isPMREMTexture = true;
  scene.environment = env;
  scene.environmentIntensity = 0.85;

  // ---------- camera ----------
  let progress = 0;
  let shown = 0;
  const A = new THREE.Vector3();
  const look = new THREE.Vector3();
  const place = (p: number, t: number) => {
    const e = p * p * (3 - 2 * p);
    const portrait = width / height < 0.9;
    const tall = portrait ? 1.16 : 1;
    const drift = opts.still ? 0 : Math.sin(t * 0.16) * 0.05;
    // Orbit from a seated view to directly above the water
    const el = THREE.MathUtils.lerp(0.43, 1.42, e);
    const R = THREE.MathUtils.lerp(8.6, 8.3, e) * tall;
    const az = THREE.MathUtils.lerp(0.1, -0.5, e) + drift;
    A.set(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R + 0.4, Math.cos(az) * Math.cos(el) * R);
    camera.position.copy(A);
    look.set(0, THREE.MathUtils.lerp(0.56, 0.5, e), 0);
    camera.lookAt(look);
  };
  const resize = (w: number, h: number) => {
    if (!w || !h) return;
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const portrait = w / h < 0.9;
    // Keep the bowl clear of the copy: right of it on wide screens, below it on tall ones
    const aspect = w / h;
    if (portrait) {
      const fit = Math.max(1, 0.8 / aspect) * (aspect > 0.55 ? 1.16 : 1);
      camera.fov = (Math.atan(Math.tan((27 * Math.PI) / 360) * fit) * 360) / Math.PI;
      camera.setViewOffset(w, h, 0, -h * (aspect > 0.55 ? 0.23 : 0.2), w, h);
    } else {
      camera.fov = aspect < 1.5 ? (27 * 1.5) / aspect : 27;
      camera.setViewOffset(w, h, -w * (aspect < 1.35 ? 0.235 : 0.215), 0, w, h);
    }
    camera.updateProjectionMatrix();
    if (opts.still && live) frame(0);
  };

  // ---------- interaction ----------
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(WATER_Y + 0.06));
  const hit = new THREE.Vector3();
  const last = new THREE.Vector2(9, 9);
  const ptr = new THREE.Vector2();
  const pointer = (nx: number, ny: number, down: boolean) => {
    if (opts.still) return;
    ptr.set(nx, ny);
    ray.setFromCamera(ptr, camera);
    if (!ray.ray.intersectPlane(plane, hit) || Math.hypot(hit.x, hit.z) > WATER_R) {
      last.set(9, 9);
      return;
    }
    const dx = last.x > 8 ? 0 : hit.x - last.x;
    const dz = last.x > 8 ? 0 : hit.z - last.y;
    const sp = Math.min(0.12, Math.hypot(dx, dz));
    if (sp > 0.004 || down) {
      drop(hit.x, hit.z, down ? -0.05 : -sp * 0.2, 0.15);
      for (const f of flowers) {
        const q = Math.hypot(f.x - hit.x, f.z - hit.z);
        if (q < 0.3) {
          f.vx += dx * (1 - q / 0.3) * 2.2;
          f.vz += dz * (1 - q / 0.3) * 2.2;
        }
      }
    }
    last.set(hit.x, hit.z);
  };

  // ---------- loop ----------
  let raf = 0;
  let visible = true;
  let live = false;
  let prev = 0;
  let time = 0;
  let acc = 0;
  let goboAt = 0;
  let inhale: boolean | null = null;
  let nextDrop = 1.2;

  const advance = (dt: number) => {
    time += dt;
    const amount = THREE.MathUtils.smoothstep(shown, 0.45, 0.9);
    // Ten-second breath: four in, six out
    const c = time % 10;
    const isIn = c < 4;
    if (isIn !== inhale) {
      inhale = isIn;
      opts.onBreath(isIn);
      if (!isIn && amount > 0.3) drop(0, 0, -0.085, 0.3);
    }
    const breath = isIn ? -Math.sin((c / 4) * Math.PI) : Math.sin(((c - 4) / 6) * Math.PI) * 0.67;
    if (time > nextDrop && amount < 0.5) {
      nextDrop = time + 2.6 + Math.random() * 2.4;
      const a = Math.random() * 7;
      drop(Math.cos(a) * 0.7, Math.sin(a) * 0.7, -0.026, 0.16);
    }
    acc = Math.min(acc + dt, 0.05);
    while (acc >= 1 / 90) {
      stepWater();
      acc -= 1 / 90;
    }
    uploadWater();
    stepFlowers(dt, breath, amount);
  };
  const frame = (now: number) => {
    const dt = Math.min(0.033, (now - prev) / 1000 || 0);
    prev = now;
    shown += (progress - shown) * (opts.still ? 1 : 1 - Math.exp(-dt * 9));
    if (!opts.still) {
      advance(dt);
      if (time - goboAt > 0.05) {
        goboAt = time;
        drawGobo(time);
      }
    }
    placeFlowers();
    place(shown, time);
    renderer.render(scene, camera);
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    frame(now);
  };
  const run2 = () => {
    cancelAnimationFrame(raf);
    if (live && visible && !opts.still) {
      prev = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };

  resize(width, height);
  placeFlowers();
  place(shown, time);

  let dead = false;
  void (async () => {
    // Everything slow overlaps: the driver compiles while this thread paints and the reflections download
    const compiled = renderer.compileAsync(scene, camera).catch(() => {});
    for (const paint of painting) paint();
    // Let the flowers settle apart before the first visible frame
    for (let i = 0; i < 700; i++) stepFlowers(0.06, 0, 0);
    flowers.forEach((f) => (f.vx = f.vz = 0));
    try {
      const levels = await reflections;
      levels.forEach((level, l) => level.forEach((data, f) => (faces[f].mipmaps[l].data = data)));
      env.needsUpdate = true;
    } catch {
      scene.environment = null; // Direct light only
      scene.add(new THREE.HemisphereLight('#fff1dc', '#8b7a5e', 1.6));
    }
    await compiled;
    if (dead) return;
    frame(performance.now());
    live = true;
    opts.onReady();
    run2();
  })();

  return {
    setProgress(p) {
      progress = p;
      if (opts.still && live) frame(0);
    },
    setVisible(v) {
      if (v === visible) return;
      visible = v;
      run2();
    },
    resize,
    pointer,
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      trash.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
