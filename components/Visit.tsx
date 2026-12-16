'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { bookable, FACEBOOK, INSTAGRAM, MAP, TERMS, wa, WHATSAPP_ALT } from '@/lib/content';

export default function Visit() {
  const [today, setToday] = useState<string>();
  useEffect(() => {
    // Ubud is on Central Indonesia Time, so "today" is today at the spa
    setToday(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date()));
  }, []);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? '').trim();
    const when = v('date') ? new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${v('date')}T00:00:00Z`)) : '';
    const text = [
      `Hello INKA${v('name') ? `, this is ${v('name')}` : ''}.`,
      v('treatment') ? `I would like to book: ${v('treatment')}, for ${v('guests')}.` : `I would like help choosing a treatment, for ${v('guests')}.`,
      when && `Preferred day: ${when}.`,
    ].filter(Boolean).join(' ');
    window.open(wa(text), '_blank', 'noopener');
  };

  return (
    <section id="visit" data-spy data-stop tabIndex={-1} className="screen visit" aria-labelledby="h-visit">
      <div className="visit-photo">
        <Image src="/img/lounge.webp" alt="Two guests talking over tea in the INKA lounge" width={1400} height={934} />
      </div>
      <div className="visit-copy">
        <h2 id="h-visit">Escape for a few hours</h2>
        <p>Tell us what you have in mind. WhatsApp opens with your message ready to send.</p>
        <form onSubmit={submit}>
          <label className="wide">
            Treatment
            <select name="treatment" defaultValue="">
              <option value="">Help me choose</option>
              {bookable.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.items.map((t) => <option key={t}>{t}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            Day
            <input type="date" name="date" min={today} autoComplete="off" />
          </label>
          <label>
            Guests
            <select name="guests" defaultValue="1 guest">
              <option>1 guest</option>
              <option>2 guests</option>
              <option>3 or more guests</option>
            </select>
          </label>
          <label className="wide">
            Your name
            <input type="text" name="name" autoComplete="given-name" maxLength={60} />
          </label>
          <button type="submit" className="btn btn-gold wide">Continue on WhatsApp</button>
        </form>
      </div>
      <footer>
        <address>
          Ubud centre, Bali
          <a href={MAP} target="_blank" rel="noopener">Open the Map</a>
        </address>
        <ul>
          <li><a href={wa('Hello INKA, I have a question.', WHATSAPP_ALT)} target="_blank" rel="noopener">+62&nbsp;823&nbsp;4094&nbsp;9955</a></li>
          <li><a href={INSTAGRAM} target="_blank" rel="noopener">Instagram</a></li>
          <li><a href={FACEBOOK} target="_blank" rel="noopener">Facebook</a></li>
          <li><a href={TERMS} target="_blank" rel="noopener">Terms &amp; Conditions</a></li>
        </ul>
        <p>© INKA Ubud Spa</p>
      </footer>
    </section>
  );
}
