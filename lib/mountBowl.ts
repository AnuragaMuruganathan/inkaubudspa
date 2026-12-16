import type { BowlScene } from './bowlScene';
import type { FromWorker, ToWorker } from './bowl.worker';

type Handlers = { still: boolean; onReady: () => void; onBreath: (inhale: boolean) => void };
type Mounted = Pick<BowlScene, 'setProgress' | 'setVisible' | 'dispose'>;

/**
 * Puts the 3D bowl into `host`. It runs in a worker, so shader compilation and the water
 * simulation never hold up scrolling; browsers without that support run it on the page instead.
 */
export function mountBowl(host: HTMLElement, { still, onReady, onBreath }: Handlers): Mounted {
  let scene: BowlScene | undefined;
  let canvas: HTMLCanvasElement;
  let gone = false;
  let progress = 0;
  let onScreen = true;

  const fresh = () => {
    canvas?.remove();
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
    return canvas;
  };
  const options = () => ({ width: host.clientWidth, height: host.clientHeight, dpr: devicePixelRatio, still, envBase: new URL('/img/', location.href).href });
  const sync = () => {
    scene?.setProgress(progress);
    scene?.setVisible(onScreen && !document.hidden);
  };

  const onPage = async () => {
    const { createBowlScene } = await import('./bowlScene');
    if (gone) return;
    const c = fresh();
    try {
      scene = createBowlScene(c, { ...options(), onReady, onBreath });
      sync();
    } catch {
      c.remove(); // No WebGL: the still image stays in place
    }
  };
  const inWorker = () => {
    const w = new Worker(new URL('./bowl.worker.ts', import.meta.url), { type: 'module' });
    const send = (m: ToWorker, move: Transferable[] = []) => w.postMessage(m, move);
    const fail = () => {
      w.terminate();
      scene = undefined;
      if (!gone) void onPage();
    };
    w.onerror = fail;
    w.onmessage = ({ data }: MessageEvent<FromWorker>) => {
      if (data.type === 'ready') onReady();
      else if (data.type === 'breath') onBreath(data.inhale);
      else fail();
    };
    const off = fresh().transferControlToOffscreen();
    send({ type: 'init', canvas: off, options: options() }, [off]);
    scene = {
      setProgress: (p) => send({ type: 'progress', p }),
      setVisible: (v) => send({ type: 'visible', v }),
      resize: (width, height) => send({ type: 'resize', w: width, h: height }),
      pointer: (x, y, down) => send({ type: 'pointer', x, y, down }),
      dispose: () => w.terminate(),
    };
    sync();
  };
  if ('transferControlToOffscreen' in HTMLCanvasElement.prototype && typeof Worker !== 'undefined') inWorker();
  else void onPage();

  const onPointer = (e: PointerEvent) => {
    const b = host.getBoundingClientRect();
    scene?.pointer(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1, e.type === 'pointerdown');
  };
  if (!still) {
    host.addEventListener('pointermove', onPointer, { passive: true });
    host.addEventListener('pointerdown', onPointer, { passive: true });
  }
  document.addEventListener('visibilitychange', sync);
  const ro = new ResizeObserver(() => scene?.resize(host.clientWidth, host.clientHeight));
  ro.observe(host);

  return {
    setProgress(p) {
      progress = p;
      scene?.setProgress(p);
    },
    setVisible(v) {
      onScreen = v;
      sync();
    },
    dispose() {
      gone = true;
      ro.disconnect();
      host.removeEventListener('pointermove', onPointer);
      host.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('visibilitychange', sync);
      scene?.dispose();
      canvas?.remove();
    },
  };
}
