'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import RippleImage from './RippleImage';
import { useReveal } from './useReveal';
import { bookText, nails, nailSteps, wa } from '@/lib/content';

const images = nails.map((t) => ({ src: t.img, alt: t.alt }));

export default function Nails() {
  const [i, setI] = useState(1);
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, (tl) => {
    tl.from('.drop', { scale: 0, duration: 0.6, stagger: { each: 0.035, from: 'start' }, ease: 'power3.out' });
  });
  return (
    <section ref={ref} id="nails" data-spy data-stop tabIndex={-1} className="screen nails" aria-labelledby="h-nails">
      <RippleImage images={images} index={i} className="nails-photo" />
      <div className="nails-copy">
        <div className="nails-head">
          <h2 id="h-nails" className="lockup">
            <Image src="/brand/lockup-nails.webp" alt="INKA Nails" width={648} height={300} />
          </h2>
          <p>OPI polish, Russian manicure techniques and fully sterilised tools, for hands or feet.</p>
        </div>
        <table>
          <caption className="sr">What each manicure or pedicure includes</caption>
          <thead>
            <tr>
              <td />
              {nails.map((t, n) => (
                <th key={t.name} scope="col" data-on={n === i}>
                  <button type="button" aria-pressed={n === i} onClick={() => setI(n)} onPointerMove={(e) => e.pointerType === 'mouse' && (e.movementX || e.movementY) && setI(n)} onFocus={() => setI(n)}>
                    {t.name}
                    <small>{t.time}</small>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {nailSteps.map((s, k) => (
              <tr key={s}>
                <th scope="row">{s}</th>
                {nails.map((t, n) => (
                  <td key={t.name} data-on={n === i}>
                    {t.has.includes(k) ? <i className="drop" aria-hidden="true" /> : null}
                    <span className="sr">{t.has.includes(k) ? 'Included' : 'Not included'}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="row">
          <a className="btn btn-ink" href={wa(bookText(`${nails[i].name} manicure`))} target="_blank" rel="noopener">Book a Manicure</a>
          <a className="link" href={wa(bookText(`${nails[i].name} pedicure`))} target="_blank" rel="noopener">Book a Pedicure</a>
        </div>
      </div>
    </section>
  );
}
