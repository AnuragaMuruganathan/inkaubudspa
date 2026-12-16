import { createBowlScene, type BowlOptions, type BowlScene } from './bowlScene';

export type ToWorker =
  | { type: 'init'; canvas: OffscreenCanvas; options: Omit<BowlOptions, 'onReady' | 'onBreath'> }
  | { type: 'progress'; p: number }
  | { type: 'visible'; v: boolean }
  | { type: 'resize'; w: number; h: number }
  | { type: 'pointer'; x: number; y: number; down: boolean };
export type FromWorker = { type: 'ready' } | { type: 'breath'; inhale: boolean } | { type: 'failed' };

const post = (m: FromWorker) => (self as unknown as Worker).postMessage(m);
let scene: BowlScene | undefined;

self.onmessage = ({ data: m }: MessageEvent<ToWorker>) => {
  if (m.type === 'init') {
    try {
      scene = createBowlScene(m.canvas, {
        ...m.options,
        onReady: () => post({ type: 'ready' }),
        onBreath: (inhale) => post({ type: 'breath', inhale }),
      });
    } catch {
      post({ type: 'failed' });
    }
  } else if (m.type === 'progress') scene?.setProgress(m.p);
  else if (m.type === 'visible') scene?.setVisible(m.v);
  else if (m.type === 'resize') scene?.resize(m.w, m.h);
  else scene?.pointer(m.x, m.y, m.down);
};
