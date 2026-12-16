import About from '@/components/About';
import Brands from '@/components/Brands';
import Facials from '@/components/Facials';
import Hair from '@/components/Hair';
import Header from '@/components/Header';
import Massages from '@/components/Massages';
import Nails from '@/components/Nails';
import Ritual from '@/components/Ritual';
import SmoothScroll from '@/components/SmoothScroll';
import Visit from '@/components/Visit';

const schema = {
  '@context': 'https://schema.org',
  '@type': 'DaySpa',
  name: 'INKA Ubud Spa',
  url: 'https://inkaubudspa.com',
  telephone: '+6281353966547',
  address: { '@type': 'PostalAddress', addressLocality: 'Ubud', addressRegion: 'Bali', addressCountry: 'ID' },
  sameAs: ['https://www.instagram.com/inkaubudspa', 'https://www.facebook.com/inkaubudspa'],
};

export default function Page() {
  return (
    <>
      <a className="skip" href="#massages">Skip to treatments</a>
      <SmoothScroll />
      <Header />
      <main>
        <Ritual />
        <Massages />
        <Facials />
        <Nails />
        <Hair />
        <About />
        <Brands />
        <Visit />
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    </>
  );
}
