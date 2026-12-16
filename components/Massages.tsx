'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import RippleImage from './RippleImage';
import { useReveal } from './useReveal';
import { bookText, massages, wa } from '@/lib/content';

const images = massages.map((t) => ({ src: t.img, alt: t.alt }));

export default function Massages() {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLElement>(null);
  const m = massages[i];
  useReveal(ref, (tl) => {
    tl.from('.massage-list li', { xPercent: -6, autoAlpha: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out' });
  });
  return (
    <section ref={ref} id="massages" data-spy data-stop tabIndex={-1} className="screen massages" aria-labelledby="h-massages">
      <div className="massages-copy">
        <h2 id="h-massages" className="lockup">
          <Image src="/brand/lockup-massages.webp" alt="INKA Signature Massages" width={859} height={300} />
        </h2>
        <ul className="massage-list">
          {massages.map((t, n) => (
            <li key={t.name}>
              <button type="button" aria-pressed={n === i} onClick={() => setI(n)} onPointerMove={(e) => e.pointerType === 'mouse' && (e.movementX || e.movementY) && setI(n)} onFocus={() => setI(n)}>
                <span>{t.name}</span>
                <small>{t.time}</small>
              </button>
            </li>
          ))}
        </ul>
        <div className="detail" aria-live="polite">
          <p key={m.name}>{m.text}</p>
          <a className="btn btn-gold" href={wa(bookText(m.name))} target="_blank" rel="noopener">
            Book {m.name}
          </a>
        </div>
      </div>
      <RippleImage images={images} index={i} className="massages-photo" />
    </section>
  );
}
