// All copy, durations and contact details come from inkaubudspa.com, lightly edited for length.

export const WHATSAPP = '6281353966547';
export const WHATSAPP_ALT = '6282340949955';
export const INSTAGRAM = 'https://www.instagram.com/inkaubudspa';
export const FACEBOOK = 'https://www.facebook.com/inkaubudspa';
export const MAP = 'https://www.google.com/maps/d/viewer?mid=1965Ew3w8NtOtQNb4C8kEuMBSOXdqhGc';
export const TERMS = 'https://inkaubudspa.com/index.php/terms-and-conditions/';

export const wa = (text: string, phone = WHATSAPP) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
export const bookText = (name: string) => `Hello INKA, I would like to book: ${name}.`;

export const nav = [
  { id: 'massages', label: 'Massages' },
  { id: 'facials', label: 'Facials' },
  { id: 'nails', label: 'Nails' },
  { id: 'hair', label: 'Hair' },
  { id: 'about', label: 'About us' },
] as const;

export type Treatment = { name: string; time: string; text: string; img: string; alt: string };

export const massages: Treatment[] = [
  { name: 'Relaxation', time: '60 or 90 min', text: 'Gentle stretches, rhythmic strokes and soothing Balinese techniques to ease stress and improve circulation.', img: '/img/massage-relaxation.webp', alt: 'Two hands gliding oil across a guest’s back' },
  { name: 'On Point', time: '60 or 90 min', text: 'Targeted thumb pressure on specific points, working deep into the muscle to release tightness and restore balance.', img: '/img/massage-on-point.webp', alt: 'Therapist pressing both thumbs along a guest’s spine' },
  { name: 'Inka Flow', time: '60 or 90 min', text: 'Our signature stretching sequence for flexibility, with a massage gun to stimulate the lymphatic system.', img: '/img/massage-flow.webp', alt: 'Massage gun working across a guest’s shoulders' },
  { name: 'Royal Four Hand', time: '120 min', text: 'Two therapists, four hands and several techniques, moving together in harmony.', img: '/img/massage-four-hand.webp', alt: 'Four hands massaging one guest’s back in unison' },
  { name: 'Divine Flower Bath', time: '120 min', text: 'A Relaxation massage, a banana leaf body wrap, an aromatherapy flower bath, then an express Hydration facial.', img: '/img/massage-flower-bath.webp', alt: 'Guest resting in a white bathtub filled with flower petals' },
];

/** `look`: where the face sits across the photo (0 to 1), kept in view while a panel is folded */
export const facials: (Treatment & { look: number })[] = [
  { name: 'Ultra Calming', time: '90 min', text: 'Soothes irritated, sensitive skin and targets redness, itching and stinging.', img: '/img/facial-calming.webp', alt: 'Cool ultrasound tool held to a guest’s forehead', look: 0.36 },
  { name: 'Deep Cleaning & Detox', time: '90 min', text: 'Clears impurities, excess oil and the effects of the environment.', img: '/img/facial-detox.webp', alt: 'Hands cleansing a guest’s face with foam', look: 0.5 },
  { name: 'Nourish Hydration', time: '90 min', text: 'Hyaluronic acid and polarised water for plumper, softer, more radiant skin.', img: '/img/facial-hydration.webp', alt: 'Grey mask brushed onto a guest’s cheek', look: 0.5 },
  { name: 'Exosomes Anti-Ageing', time: '90 min', text: 'Exosomes and plant stem cell technology to improve firmness and density.', img: '/img/facial-exosomes.webp', alt: 'Fingertips massaging a guest’s brow', look: 0.5 },
];

export const nailSteps = ['Shaping', 'Cuticle grooming', 'Cleaning', 'Exfoliation', 'Massage', 'Polish', 'Vitamin'];
export const nails = [
  { name: 'Express', time: '45 min', has: [0, 2, 5, 6], img: '/img/nails-express.webp', alt: 'Coral polish brushed onto a guest’s nails' },
  { name: 'Luxury', time: '60 min', has: [0, 1, 2, 3, 4, 5, 6], img: '/img/nails-luxury.webp', alt: 'Cuticles groomed by hand with fine nippers' },
  { name: 'Gentlemen', time: '45 min', has: [0, 1, 2, 4, 6], img: '/img/nails-gentlemen.webp', alt: 'A gentleman having a manicure in an armchair' },
];

export type Hair = { name: string; from: number; to?: number; brand: 'Davines' | 'Olaplex' | 'Either'; text: string; img: number };
export const hairImages = [
  { src: '/img/hair-davines.webp', alt: 'Guest reclining while a therapist lathers their hair' },
  { src: '/img/hair-olaplex.webp', alt: 'Fingers combing treatment through damp hair' },
  { src: '/img/hair-wash.webp', alt: 'Close view of hair being washed at the basin' },
  { src: '/img/hair-dry.webp', alt: 'Stylist combing a guest’s freshly treated hair' },
];
export const hair: Hair[] = [
  { name: 'Inka Wash & Go', from: 15, to: 25, brand: 'Either', text: 'A tailored cleanse and quick dry. Our specialist advises whether Davines or Olaplex suits you best.', img: 2 },
  { name: 'Express Hair Spa', from: 30, brand: 'Davines', text: 'Shampoo, mask, conditioner, energising gel and leave-in spray to pamper hair and scalp.', img: 0 },
  { name: 'Deep Shine', from: 30, brand: 'Olaplex', text: 'A quick ritual that gives moisture and shine, with N.4, the 4 in 1 mask and N.7.', img: 1 },
  { name: 'Olaplex Express', from: 40, brand: 'Olaplex', text: 'Strengthens and repairs for healthier, shinier hair, with N.2, N.4, N.5, N.6 and N.7.', img: 1 },
  { name: 'Blow Dry', from: 45, brand: 'Either', text: 'Add a blow dry to any Olaplex or Davines hair spa treatment.', img: 3 },
  { name: 'Chelating Treatment', from: 45, brand: 'Olaplex', text: 'Potent vitamin C cleans the scalp and protects against pollution and free radicals.', img: 2 },
  { name: 'Luxury Beauty by\u00a0OI', from: 60, brand: 'Davines', text: 'A full Davines ritual, from relaxation oil to hand cream, for shine and silkiness.', img: 0 },
  { name: 'Stand Alone', from: 60, brand: 'Olaplex', text: 'The full Olaplex experience: repairs the damage and moisturises deeply.', img: 1 },
  { name: 'Renewal Ritual', from: 90, brand: 'Davines', text: 'Customised scalp care in four versions: energising, purifying, rebalancing and well-being.', img: 0 },
];

export const brands = [
  { name: 'Sensatia Botanicals', use: 'Massage oils and body care', logo: '/brand/sensatia.webp', lw: 503, img: '/img/brand-sensatia.webp', alt: 'Sensatia jars and pump bottle on a rattan tray' },
  { name: 'Skeyndor', use: 'Facials by skin concern', logo: '/brand/skeyndor.webp', lw: 531, img: '/img/brand-skeyndor.webp', alt: 'Skeyndor products standing in window light' },
  { name: 'OPI', use: 'Manicures and pedicures', logo: '/brand/opi.webp', lw: 420, img: '/img/brand-opi.webp', alt: 'Six bottles of OPI polish in a row' },
];

export const bookable = [
  { group: 'Massages', items: massages.map((m) => m.name) },
  { group: 'Facials', items: facials.map((m) => m.name) },
  { group: 'Nails', items: ['Express Manicure', 'Luxury Manicure', 'Express Pedicure', 'Luxury Pedicure', 'Manicure for Gentlemen', 'Pedicure for Gentlemen'] },
  { group: 'Hair', items: hair.map((h) => h.name) },
];
