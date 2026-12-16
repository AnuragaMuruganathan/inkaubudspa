'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { nav } from '@/lib/content';

export default function Header() {
  const [active, setActive] = useState('home');
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-50% 0px -49% 0px' },
    );
    document.querySelectorAll('[data-spy]').forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    const mq = matchMedia('(min-width: 900px)');
    const close = () => setOpen(false);
    addEventListener('keydown', onKey);
    mq.addEventListener('change', close);
    return () => {
      removeEventListener('keydown', onKey);
      mq.removeEventListener('change', close);
    };
  }, [open]);

  return (
    <header className="bar">
      <a href="#home" className="bar-logo" aria-label="INKA Ubud Spa, back to top">
        <Image src="/brand/inka-ink.webp" alt="INKA" width={400} height={120} priority />
      </a>
      <button ref={toggle} type="button" className="bar-toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>
        {open ? 'Close' : 'Menu'}
      </button>
      <nav id="menu" aria-label="Main" data-open={open}>
        {nav.map((n) => (
          <a key={n.id} href={`#${n.id}`} aria-current={active === n.id ? 'true' : undefined} onClick={() => setOpen(false)}>
            {n.label}
          </a>
        ))}
        <a href="#visit" className="btn btn-ink" onClick={() => setOpen(false)}>Book a Visit</a>
      </nav>
    </header>
  );
}
