'use client';
import { useEffect, useRef } from 'react';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
// The next photo surfaces through a ring travelling outward from the point of touch
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D a,b;uniform vec2 ra,rb,o;uniform float t,asp;
vec2 fit(vec2 u,vec2 r){return (u-.5)*r+.5;}
void main(){vec2 q=v-o;q.x*=asp;float d=length(q);float R=t*(1.35+asp);float w=d-R;
float fade=sin(t*3.14159);float k=exp(-w*w*26.)*fade;
vec2 n=d>.001?q/d:vec2(0.);n.x/=asp;vec2 off=n*sin(w*38.)*k*.035;
float m=1.-smoothstep(-.11,.07,w);
vec3 A=texture2D(a,fit(v+off,ra)).rgb,B=texture2D(b,fit(v+off,rb)).rgb;
vec3 c=mix(A,B,t>=1.?1.:m*step(.0001,t));c+=k*max(0.,cos(w*38.))*.07;gl_FragColor=vec4(c,1.);}`;

type Tex = { bmp?: ImageBitmap; t?: WebGLTexture; r: number };
type Engine = {
  /** Uploads photos and draws once, out of sight, so the first ripple starts smoothly */
  warm: (photos: Tex[], w: number, h: number) => void;
  load: (src: string) => Promise<Tex>;
  draw: (to: CanvasRenderingContext2D, a: Tex, b: Tex, o: [number, number], t: number) => boolean;
};

// One WebGL context serves every photo on the page; each block only keeps a light 2D canvas
let engine: Engine | null | undefined;
function getEngine(): Engine | null {
  if (engine !== undefined) return engine;
  engine = null;
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.bindAttribLocation(prog, 0, 'p');
  gl.linkProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // Uniforms are looked up on first use, by which time the driver has linked the program
  let U: Record<string, WebGLUniformLocation | null> | undefined;
  const uniforms = () => {
    if (U) return U;
    gl.useProgram(prog);
    U = Object.fromEntries(['a', 'b', 'ra', 'rb', 'o', 't', 'asp'].map((n) => [n, gl.getUniformLocation(prog, n)]));
    gl.uniform1i(U.a, 0);
    gl.uniform1i(U.b, 1);
    return U;
  };
  // Wait for the link without blocking, where the browser can report it
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const linked = (async () => {
    while (par && !gl.isContextLost() && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) await new Promise((f) => setTimeout(f, 30));
  })();
  // Photos reach the GPU only when a ripple needs them, never while scrolling
  const bind = (unit: number, x: Tex) => {
    gl.activeTexture(unit);
    if (x.t) return gl.bindTexture(gl.TEXTURE_2D, x.t);
    x.t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, x.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, x.bmp!);
    for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, val);
    x.bmp!.close();
    x.bmp = undefined;
  };
  const cache = new Map<string, Promise<Tex>>();
  engine = {
    load(src) {
      let hit = cache.get(src);
      if (!hit) {
        hit = (async () => {
          const res = await fetch(src);
          if (!res.ok) throw new Error(src);
          const bmp = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY' });
          await linked;
          const out: Tex = { bmp, r: bmp.width / bmp.height };
          return out;
        })();
        hit.catch(() => cache.delete(src));
        cache.set(src, hit);
      }
      return hit;
    },
    warm(photos, w, h) {
      const scrap = document.createElement('canvas');
      scrap.width = w;
      scrap.height = h;
      const to = scrap.getContext('2d', { alpha: false });
      if (to) for (const x of photos) engine?.draw(to, photos[0], x, [0.5, 0.5], 0.5);
    },
    draw(to, a, b, o, t) {
      if (gl.isContextLost()) return false;
      const { width, height } = to.canvas;
      if (cv.width !== width || cv.height !== height) {
        cv.width = width;
        cv.height = height;
      }
      const u = uniforms();
      const asp = width / height;
      const fit = (r: number): [number, number] => (asp > r ? [1, r / asp] : [asp / r, 1]);
      gl.viewport(0, 0, width, height);
      bind(gl.TEXTURE0, a);
      bind(gl.TEXTURE1, b);
      gl.uniform2f(u.ra, ...fit(a.r));
      gl.uniform2f(u.rb, ...fit(b.r));
      gl.uniform2f(u.o, ...o);
      gl.uniform1f(u.t, t);
      gl.uniform1f(u.asp, asp);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      to.drawImage(cv, 0, 0);
      return true;
    },
  };
  return engine;
}

type Props = { images: { src: string; alt: string }[]; index: number; className?: string; focus?: string };

/** Crossfades photographs with a water ripple. Falls back to plain images without WebGL or with reduced motion. */
export default function RippleImage({ images, index, className = '', focus = '50% 50%' }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ show: (i: number) => void } | null>(null);
  const origin = useRef<[number, number]>([0.3, 0.5]);
  const want = useRef(index);

  useEffect(() => {
    want.current = index;
    api.current?.show(index);
  }, [index]);

  useEffect(() => {
    const el = host.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let stop = () => {};
    const init = () => {
      const gpu = getEngine();
      const cv = document.createElement('canvas');
      const paint = cv.getContext('2d', { alpha: false });
      if (!gpu || !paint) return;
      const tex: (Tex | undefined)[] = [];
      const load = async (i: number) => (tex[i] ??= await gpu.load(images[i].src));
      let cur = -1;
      let next = -1;
      let t = 1;
      let raf = 0;
      let dead = false;
      let began = 0;
      const draw = () => {
        const A = tex[cur];
        const B = tex[next] ?? A;
        if (!A || !B) return;
        if (A === B && A.bmp) {
          // At rest before any ripple: an ordinary cover-fit paint (the bitmap is stored upside down for WebGL)
          const k = Math.max(cv.width / A.bmp.width, cv.height / A.bmp.height);
          const [w, h] = [A.bmp.width * k, A.bmp.height * k];
          paint.setTransform(1, 0, 0, -1, 0, cv.height);
          paint.drawImage(A.bmp, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
          paint.setTransform(1, 0, 0, 1, 0, 0);
          return;
        }
        // If the GPU context is lost, the plain photo underneath takes over
        if (!gpu.draw(paint, A, B, origin.current, t)) delete cv.dataset.on;
      };
      const step = (now: number) => {
        began ||= now;
        const l = Math.min(1, (now - began) / 1150);
        t = l < 1 ? 1 - Math.pow(1 - l, 2.2) : 1;
        draw();
        if (l < 1) raf = requestAnimationFrame(step);
        else {
          cur = next;
          if (want.current !== cur) void show(want.current);
        }
      };
      const show = async (i: number) => {
        await load(i).catch(() => null);
        if (dead || want.current !== i || !tex[i]) return;
        if (cur < 0) {
          cur = next = i;
          t = 1;
          size();
          cv.dataset.on = 'true';
          return;
        }
        if (i === next) return;
        // Interruptible: start again from whichever photo is mostly visible
        if (t < 1) cur = t > 0.45 ? next : cur;
        next = i;
        cancelAnimationFrame(raf);
        began = 0;
        raf = requestAnimationFrame(step);
      };
      const size = () => {
        const r = Math.min(devicePixelRatio, 1.5);
        cv.width = Math.max(1, Math.round(el.clientWidth * r));
        cv.height = Math.max(1, Math.round(el.clientHeight * r));
        draw();
      };
      cv.setAttribute('aria-hidden', 'true');
      el.appendChild(cv);
      const ro = new ResizeObserver(size);
      ro.observe(el);
      const onPt = (e: PointerEvent) => {
        const b = el.getBoundingClientRect();
        const c = (n: number) => Math.min(1, Math.max(0, n));
        origin.current = [c((e.clientX - b.left) / b.width), 1 - c((e.clientY - b.top) / b.height)];
      };
      addEventListener('pointermove', onPt, { passive: true });
      addEventListener('pointerdown', onPt, { passive: true });
      api.current = { show: (i) => void show(i) };
      const still = () => new Promise<void>((done) => {
        let id = 0;
        const wait = () => {
          clearTimeout(id);
          id = window.setTimeout(() => {
            removeEventListener('scroll', wait);
            done();
          }, 350);
        };
        addEventListener('scroll', wait, { passive: true });
        wait();
      });
      void (async () => {
        await show(want.current);
        await Promise.all(images.map((_, i) => load(i).catch(() => null)));
        // One photo at a time, and only while the page is at rest
        for (let i = 0; i < images.length; i++) {
          await still();
          if (dead) return;
          if (t >= 1 && tex[i]?.bmp) gpu.warm([tex[i]!], cv.width, cv.height);
        }
      })();
      stop = () => {
        dead = true;
        api.current = null;
        cancelAnimationFrame(raf);
        ro.disconnect();
        removeEventListener('pointermove', onPt);
        removeEventListener('pointerdown', onPt);
        cv.remove();
      };
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        init();
      },
      { rootMargin: '80%' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      stop();
    };
  }, [images]);

  return (
    <div ref={host} className={`ripple ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={images[index].src} alt={images[index].alt} loading="lazy" decoding="async" width={1200} height={831} style={{ objectPosition: focus }} />
    </div>
  );
}
