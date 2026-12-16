'use client';
import { useRef } from 'react';
import Image from 'next/image';
import { useReveal } from './useReveal';
import { brands } from '@/lib/content';

export default function Brands() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, (tl) => {
    tl.from('.shelf .shot', { yPercent: 14, scale: 1.3, duration: 1.4, stagger: 0.09, ease: 'power3.out' });
  });
  return (
    <section ref={ref} id="products" data-spy data-stop tabIndex={-1} className="screen brands" aria-labelledby="h-brands">
      <div className="brands-head">
        <h2 id="h-brands">We only use brands we trust on your skin, hands and hair</h2>
        <p>Essential oils, natural elements and renowned professional ranges.</p>
      </div>
      <ul className="shelf">
        {brands.map((b) => (
          <li key={b.name}>
            <div className="shot-wrap">
              <Image className="shot" src={b.img} alt={b.alt} width={760} height={1100} />
            </div>
            <div className="marks">
              <Image src={b.logo} alt={b.name} width={b.lw} height={130} />
            </div>
            <p>{b.use}</p>
          </li>
        ))}
        <li>
          <div className="shot-wrap">
            <Image className="shot" src="/img/brand-hair.webp" alt="Hair treatment below a lit shelf of Davines bottles" width={760} height={1013} style={{ objectPosition: '50% 20%' }} />
          </div>
          <div className="marks">
            <Image src="/brand/davines.webp" alt="Davines" width={342} height={130} />
            <Image src="/brand/olaplex.webp" alt="Olaplex" width={557} height={130} />
          </div>
          <p>Hair rituals and repair</p>
        </li>
      </ul>
    </section>
  );
}
