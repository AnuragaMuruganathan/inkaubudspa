'use client';
import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Runs a section's own entrance timeline when it arrives. Skipped entirely for reduced motion. */
export function useReveal(ref: RefObject<HTMLElement | null>, build: (tl: gsap.core.Timeline, el: HTMLElement) => void, scrub = false) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mm = gsap.matchMedia(el);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({
        scrollTrigger: scrub ? { trigger: el, start: 'top 85%', end: 'top 22%', scrub: 0.5 } : { trigger: el, start: 'top 55%', once: true },
      });
      build(tl, el);
    });
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
