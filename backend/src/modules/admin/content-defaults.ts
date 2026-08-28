import type { NewCollection } from '@/db/schema/collections.js';
import type { NewOffer } from '@/db/schema/offers.js';
import type { NewProductCategory } from '@/db/schema/product-categories.js';
import type { NewSiteSettings } from '@/db/schema/site-settings.js';

export const DEFAULT_COLLECTIONS: Omit<NewCollection, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    slug: 'wedding',
    name: 'Wedding',
    description:
      'Handcrafted pieces for the most important celebrations of your life. From sherwanis to bandhgalas, every detail is considered.',
    tagline: 'Made for the moments that deserve more.',
    heroImage: '/images/collections/wedding-hero.jpg',
    image: '/images/collections/wedding.jpg',
    sortOrder: 1,
    published: true,
  },
  {
    slug: 'formal',
    name: 'Formal',
    description:
      'Suits, blazers and shirts for the man who commands the room. Precision tailoring meets timeless style.',
    tagline: 'Dress for the position you want.',
    heroImage: '/images/collections/formal-hero.jpg',
    image: '/images/collections/formal.jpg',
    sortOrder: 2,
    published: true,
  },
  {
    slug: 'casual',
    name: 'Casual',
    description:
      'Refined casual wear for weekends, travel and everyday life. Effortlessly polished, never overdressed.',
    tagline: 'Style without trying too hard.',
    heroImage: '/images/collections/casual-hero.jpg',
    image: '/images/collections/casual.jpg',
    sortOrder: 3,
    published: true,
  },
  {
    slug: 'party',
    name: 'Party',
    description:
      'Statement pieces for evenings that call for something special. Velvet, silk and bold colour.',
    tagline: 'Own the night.',
    heroImage: '/images/collections/party-hero.jpg',
    image: '/images/collections/party.jpg',
    sortOrder: 4,
    published: true,
  },
  {
    slug: 'ethnic',
    name: 'Ethnic',
    description:
      'Contemporary Indian wear rooted in tradition. Kurtas, bandhgalas and fusion pieces for the modern Indian man.',
    tagline: 'Heritage, reimagined.',
    heroImage: '/images/collections/ethnic-hero.jpg',
    image: '/images/collections/ethnic.jpg',
    sortOrder: 5,
    published: true,
  },
  {
    slug: 'suits',
    name: 'Suits',
    description:
      'Power dressing defined. Two-piece and three-piece suits in premium fabrics with modern tailoring.',
    tagline: 'The suit makes the man.',
    heroImage: '/images/collections/suits-hero.jpg',
    image: '/images/collections/suits.jpg',
    sortOrder: 6,
    published: true,
  },
];

const defaultTerms =
  'Offer valid on selected products only. Cannot be combined with other promotions. Store reserves the right to withdraw the offer without prior notice.';

export const DEFAULT_OFFERS: Omit<NewOffer, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: 'Wedding Edit',
    description:
      'Up to 20% off on our curated wedding collection. Invest in the look that lasts a lifetime.',
    discount: 'Up to 20% Off',
    collection: 'wedding',
    code: 'WEDDING20',
    validUntil: '31 March 2026',
    expiresAt: '2026-03-31',
    terms: defaultTerms,
    sortOrder: 1,
    published: true,
  },
  {
    title: 'Festive Season',
    description:
      'Celebrate in style with special pricing on ethnic wear. Kurtas, bandhgalas and accessories.',
    discount: 'Up to 15% Off',
    collection: 'ethnic',
    code: 'FESTIVE15',
    validUntil: '30 April 2026',
    expiresAt: '2026-04-30',
    terms: defaultTerms,
    sortOrder: 2,
    published: true,
  },
  {
    title: 'Blazer Collection',
    description: 'Selected blazers at special pricing. Upgrade your formal wardrobe.',
    discount: 'Starting at ₹6,999',
    collection: 'formal',
    code: null,
    validUntil: 'While stocks last',
    expiresAt: null,
    terms: `${defaultTerms} While stocks last.`,
    sortOrder: 3,
    published: true,
  },
  {
    title: 'New Season Casuals',
    description:
      'Fresh arrivals in casual wear. Premium fabrics, relaxed fits, refined details.',
    discount: '10% Off First Purchase',
    collection: 'casual',
    code: 'NEWSEASON',
    validUntil: '31 March 2026',
    expiresAt: '2026-03-31',
    terms: defaultTerms,
    sortOrder: 4,
    published: true,
  },
];

export const DEFAULT_PRODUCT_CATEGORIES: Omit<
  NewProductCategory,
  'id' | 'createdAt' | 'updatedAt'
>[] = [
  { name: 'Blazers', sortOrder: 1, published: true },
  { name: 'Sherwanis', sortOrder: 2, published: true },
  { name: 'Suits', sortOrder: 3, published: true },
  { name: 'Ethnic', sortOrder: 4, published: true },
  { name: 'Shirts', sortOrder: 5, published: true },
  { name: 'Kurtas', sortOrder: 6, published: true },
  { name: 'Footwear', sortOrder: 7, published: true },
  { name: 'Accessories', sortOrder: 8, published: true },
  { name: 'Casual', sortOrder: 9, published: true },
  { name: 'Trousers', sortOrder: 10, published: true },
];

export const DEFAULT_SITE_SETTINGS: Omit<NewSiteSettings, 'id' | 'updatedAt'> = {
  tagline: 'The Art of Dressing Well',
  description:
    'Premium menswear for weddings, celebrations and every occasion worth dressing for. Located at Katra Mohalla, Hanuman Bazariya, Bhind, Madhya Pradesh.',
  aboutHeadline: 'The story behind\nThe Gentleman Store',
  aboutIntro:
    'Premium menswear from Bhind — tailored taste, honest craft, and service that feels personal.',
  aboutStoryTitle: 'A commitment to dressing well',
  aboutStory:
    'The Gentleman Store was born from a simple belief: every man deserves well-crafted clothing that reflects his taste and ambition.\n\nBased in Bhind, we curate traditional Indian wear and contemporary Western formalwear — selected for quality, fit, and lasting style.\n\nOur stylists understand that dressing well is personal. We help you find pieces that feel authentically you.',
  address: 'Katra Mohalla, Hanuman Bazariya, Bhind, Madhya Pradesh',
  phone: '+91 93997 39395',
  whatsappNumber: '919399739395',
  email: 'hello@thegentlemanstore.in',
  hoursWeekdays: '10:00 AM – 9:00 PM',
  hoursWeekends: '10:00 AM – 10:00 PM',
};
