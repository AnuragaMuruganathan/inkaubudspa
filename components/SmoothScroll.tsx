'use client';
import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const navHeight = () => document.querySelector('header')?.offsetHeight ?? 0;

/** Lenis smoothing, in-page links, and a gentle settle so each section rests exactly inside the screen. */
export default function SmoothScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
    const tick = (t: number) => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const go = (id: string) => {
      const el = document.getElementById(id);
      if (!el) return false;
      lenis.scrollTo(el, { duration: 1.25, easing: (t) => 1 - Math.pow(1 - t, 4), lock: false });
      return true;
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      const id = a?.hash.slice(1);
      if (!id || !go(id)) return;
      e.preventDefault();
      history.pushState(null, '', `#${id}`);
      const target = document.getElementById(id)!;
      target.focus({ preventScroll: true });
    };
    const onPop = () => go(location.hash.slice(1) || 'home');
    document.addEventListener('click', onClick);
    addEventListener('popstate', onPop);

    // Settle only for wheel and trackpad. Touch uses CSS scroll snapping instead.
    let timer: ReturnType<typeof setTimeout>;
    const settle = () => {
      const screen = innerHeight - navHeight();
      if (innerHeight < 620 || lenis.isStopped) return;
      const y = scrollY;
      let best = Infinity;
      for (const s of document.querySelectorAll<HTMLElement>('[data-stop]')) {
        const top = s.getBoundingClientRect().top + y - navHeight();
        if (Math.abs(top - y) < Math.abs(best - y)) best = top;
      }
      const d = Math.abs(best - y);
      if (d > 2 && d < screen * 0.5) lenis.scrollTo(best, { duration: 0.9, easing: (t) => 1 - Math.pow(1 - t, 3) });
    };
    const onWheel = () => {
      clearTimeout(timer);
      timer = setTimeout(settle, 190);
    };
    if (matchMedia('(pointer: fine)').matches) addEventListener('wheel', onWheel, { passive: true });

    if (location.hash) requestAnimationFrame(() => go(location.hash.slice(1)));
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => {
      clearTimeout(timer);
      removeEventListener('wheel', onWheel);
      removeEventListener('popstate', onPop);
      document.removeEventListener('click', onClick);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
  return null;
}
