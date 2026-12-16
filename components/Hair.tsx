'use client';
import { useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import RippleImage from './RippleImage';
import { useReveal } from './useReveal';
import { bookText, hair, hairImages, wa } from '@/lib/content';

const MAX = 90;
// Fine hairs per lock, each with its own slow wave. Fixed precision keeps server and client markup identical.
const strands = hair.map((_, n) =>
  Array.from({ length: 17 }, (_, k) => {
    const u = k / 16 - 0.5;
    const wave = Math.sin(n * 1.9) * 5;
    const own = Math.sin(n * 2.1 + k * 2.3) * 2.2;
    const x = (v: number) => (25 + v).toFixed(1);
    return `M${x(u * 26)} 0C${x(u * 28 + wave + own)} 70 ${x(u * 24 - wave)} 130 ${x(u * 20 + own)} 190S${x(u * 9 + wave * 0.6)} 270 ${x(u * 2.4 + own * 0.3)} ${290 + ((k * 7) % 11)}`;
  }),
);

export default function Hair() {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLElement>(null);
  const h = hair[i];
  useReveal(ref, (tl) => {
    tl.from('.lock', { '--grow': 0, duration: 1.3, stagger: 0.06, ease: 'power3.out' });
  });
  const full = h.brand === 'Either' || h.name.startsWith('Olaplex') ? h.name : `${h.brand} ${h.name}`;
  return (
    <section ref={ref} id="hair" data-spy data-stop tabIndex={-1} className="screen hair" aria-labelledby="h-hair">
      <div className="hair-top">
        <h2 id="h-hair" className="lockup">
          <Image src="/brand/lockup-hair.webp" alt="INKA Hair" width={559} height={300} />
        </h2>
        <div className="detail" aria-live="polite">
          <h3>{full}</h3>
          <p>{h.text}</p>
          <a className="btn btn-gold" href={wa(bookText(full))} target="_blank" rel="noopener">Book This Treatment</a>
        </div>
      </div>
      <RippleImage images={hairImages} index={h.img} className="hair-photo" />
      <ul className="locks" aria-label="Hair treatments, shortest to longest">
        {hair.map((t, n) => (
          <li key={t.name} className="lock" style={{ '--len': (t.to ?? t.from) / MAX } as CSSProperties}>
            <button type="button" aria-pressed={n === i} onClick={() => setI(n)} onPointerMove={(e) => e.pointerType === 'mouse' && (e.movementX || e.movementY) && setI(n)} onFocus={() => setI(n)}>
              <span className="lock-name">{t.name}</span>
              <span className="lock-line" aria-hidden="true">
                <svg viewBox="0 0 50 300" preserveAspectRatio="none" fill="none">
                  {strands[n].map((d) => (
                    <path key={d} d={d} vectorEffect="non-scaling-stroke" />
                  ))}
                </svg>
              </span>
              <span className="lock-time">
                {t.to ? `${t.from}–${t.to}` : t.from}
                <small>&nbsp;min</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
