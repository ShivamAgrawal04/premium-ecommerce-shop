export interface Offer {
  id: string;
  title: string;
  description: string;
  discount: string;
  collection?: string;
  code?: string;
  validUntil: string;
  expiresAt?: string | null;
  terms?: string;
}

export const offers: Offer[] = [
  {
    id: "off-001",
    title: "Wedding Edit",
    description: "Up to 20% off on our curated wedding collection. Invest in the look that lasts a lifetime.",
    discount: "Up to 20% Off",
    collection: "wedding",
    code: "WEDDING20",
    validUntil: "31 March 2026",
    expiresAt: "2026-03-31",
    terms: "Offer valid on selected products only. Cannot be combined with other promotions.",
  },
  {
    id: "off-002",
    title: "Festive Season",
    description: "Celebrate in style with special pricing on ethnic wear. Kurtas, bandhgalas and accessories.",
    discount: "Up to 15% Off",
    collection: "ethnic",
    code: "FESTIVE15",
    validUntil: "30 April 2026",
    expiresAt: "2026-04-30",
    terms: "Offer valid on selected products only. Cannot be combined with other promotions.",
  },
  {
    id: "off-003",
    title: "Blazer Collection",
    description: "Selected blazers at special pricing. Upgrade your formal wardrobe.",
    discount: "Starting at ₹6,999",
    collection: "formal",
    validUntil: "While stocks last",
    expiresAt: null,
    terms: "While stocks last. Cannot be combined with other promotions.",
  },
  {
    id: "off-004",
    title: "New Season Casuals",
    description: "Fresh arrivals in casual wear. Premium fabrics, relaxed fits, refined details.",
    discount: "10% Off First Purchase",
    collection: "casual",
    code: "NEWSEASON",
    validUntil: "31 March 2026",
    expiresAt: "2026-03-31",
    terms: "First purchase only. Offer valid on selected products.",
  },
];
