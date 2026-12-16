'use client';
import { useRef } from 'react';
import Image from 'next/image';
import { useReveal } from './useReveal';

export default function About() {
  const ref = useRef<HTMLElement>(null);
  useReveal(
    ref,
    (tl) => {
      // Walk through the doorway: an arch that widens into the whole room
      tl.fromTo('.door', { clipPath: 'inset(16% 32% 0% 32% round 360px 360px 0px 0px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)', ease: 'none' }, 0)
        .fromTo('.door img', { scale: 1.22 }, { scale: 1, ease: 'none' }, 0);
    },
    true,
  );
  return (
    <section ref={ref} id="about" data-spy data-stop tabIndex={-1} className="screen about" aria-labelledby="h-about">
      <div className="about-copy">
        <h2 id="h-about" className="lockup">
          <Image src="/brand/lockup-about.webp" alt="INKA About us" width={671} height={300} />
        </h2>
        <p className="lede">The place you’ll never want to leave.</p>
        <p>Mediterranean landscapes and the soulful spirit of South America meet in the centre of Ubud: natural materials, quiet rooms and a few hours of calm.</p>
        <p>Choose a single room, or a double room with a bathtub for two.</p>
      </div>
      <figure className="about-small">
        <Image src="/img/reception.webp" alt="Reception with rattan lamps, armchairs and an arched wooden door" width={1100} height={1649} />
        <figcaption>Reception</figcaption>
      </figure>
      <figure className="about-small">
        <Image src="/img/room-single.webp" alt="Single treatment room with a batik robe on the wall" width={1100} height={733} />
        <figcaption>Single room</figcaption>
      </figure>
      <figure className="door">
        <Image src="/img/room-double.webp" alt="Double treatment room with two beds, a bathtub and rattan lamps" width={1500} height={1000} />
      </figure>
    </section>
  );
}
