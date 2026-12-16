'use client';
import { useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import { useReveal } from './useReveal';
import { bookText, facials, wa } from '@/lib/content';

/** Four photographs on a folding screen: the chosen panel slides open, the others stay as slim slices. */
export default function Facials() {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLElement>(null);
  useReveal(
    ref,
    (tl) => {
      // The screen unfolds from the right edge as the section arrives
      tl.fromTo('.panel-leaf', { xPercent: (n: number) => n * 26 }, { xPercent: 0, ease: 'none' });
    },
    true,
  );
  return (
    <section ref={ref} id="facials" data-spy data-stop tabIndex={-1} className="screen facials" aria-labelledby="h-facials">
      <h2 id="h-facials" className="lockup">
        <Image src="/brand/lockup-facials.webp" alt="INKA Facials" width={702} height={300} />
      </h2>
      <p className="facials-intro">Each facial is designed around one skin concern. Every session lasts 90&nbsp;minutes and ends with sun protection.</p>
      <a className="btn btn-ink" href={wa(bookText(`${facials[i].name} facial`))} target="_blank" rel="noopener">
        Book {facials[i].name}
      </a>
      <ul className="panels">
        {facials.map((t, n) => (
          <li key={t.name} className="panel" data-open={n === i} style={{ '--n': n, '--after': n > i ? 1 : 0, '--look': t.look } as CSSProperties}>
            <button
              type="button"
              className="panel-leaf"
              aria-pressed={n === i}
              onClick={() => setI(n)}
              onPointerMove={(e) => e.pointerType === 'mouse' && (e.movementX || e.movementY) && setI(n)}
              onFocus={() => setI(n)}
            >
              <span className="panel-photo">
                <Image src={t.img} alt={t.alt} width={1100} height={762} />
              </span>
              <strong>{t.name.split(/(\S+-\S+)/).map((w) => (w.includes('-') ? <span key={w} className="whole">{w}</span> : w))}</strong>
              <span className="panel-text">{t.text}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
