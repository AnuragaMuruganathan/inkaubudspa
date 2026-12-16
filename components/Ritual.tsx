'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { mountBowl } from '@/lib/mountBowl';

gsap.registerPlugin(ScrollTrigger);

/** Two screens sharing one 3D bowl: scrolling lifts the camera from a seated view to straight above the water. */
export default function Ritual() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const breath = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // It lives in a worker, so there is no reason to wait for the page to go idle
    const scene = mountBowl(stage.current!, {
      still,
      onReady: () => setReady(true),
      onBreath: (i) => {
        if (breath.current) breath.current.dataset.in = String(i);
      },
    });

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (s) => scene.setProgress(s.progress),
        },
      });
      // The first message has fully left before the second arrives
      tl.to('.hero-copy', { autoAlpha: 0, y: -40, duration: 0.36 }, 0.06)
        .fromTo('.breath-copy', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.34 }, 0.54)
        .to({}, { duration: 0.12 });
    }, el);
    const io = new IntersectionObserver(([e]) => scene.setVisible(e.isIntersecting));
    io.observe(el);
    return () => {
      io.disconnect();
      ctx.revert();
      scene.dispose();
    };
  }, []);

  return (
    <section ref={root} className="ritual" id="home" data-spy tabIndex={-1} aria-label="Welcome">
      <span className="stop" data-stop style={{ top: 0 }} />
      <span className="stop" data-stop style={{ top: 'var(--screen)' }} id="breathe" />
      <div className="ritual-stage">
        <div ref={stage} className="ritual-canvas" data-ready={ready}>
          <picture>
            <source media="(max-aspect-ratio: 9/10)" srcSet="/img/bowl-tall.webp" />
            <img src="/img/bowl-wide.webp" alt="Brass foot bath filled with water, daisies and bougainvillea" width={1600} height={900} fetchPriority="high" />
          </picture>
        </div>
        <div className="ritual-copy hero-copy">
          <h1>
            <Image src="/brand/inka-spa-ink.webp" alt="INKA Spa, Ubud" width={805} height={420} priority />
          </h1>
          <p className="lede">A quiet boutique spa in the centre of Ubud, where the bustling world stays outside for a few hours.</p>
          <div className="row">
            <a className="btn btn-ink" href="#visit">Book a Visit</a>
            <a className="link" href="#massages">See Treatments</a>
          </div>
        </div>
        <div className="ritual-copy breath-copy">
          <blockquote>Sometimes the most important thing in a whole day is the rest we take between two deep breaths.</blockquote>
          <p>Our treatments begin with a short breathwork session, to relax the body and unwind the mind. Follow the flowers.</p>
          <span ref={breath} className="breath" data-in="true" aria-hidden="true">
            <i />
            <b>Breathe in</b>
            <b>Breathe out</b>
          </span>
        </div>
      </div>
    </section>
  );
}
