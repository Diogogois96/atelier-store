// Placeholder editorial content (navigation, hero, collections, footer).
// Images are Unsplash photos chosen to show no third-party branding.

export type Collection = {
  slug: string;
  title: string;
  description: string;
  image: string;
};

export type NavLink = { label: string; href: string };

export function unsplash(id: string, width = 1600) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;
}

export const navLinks: NavLink[] = [
  { label: "New In", href: "/collections/new-in" },
  { label: "Women", href: "/collections/women" },
  { label: "Men", href: "/collections/men" },
  { label: "Bags", href: "/collections/bags" },
  { label: "Accessories", href: "/collections/accessories" },
  { label: "Gifts", href: "/collections/gifts" },
];

export const hero = {
  eyebrow: "Autumn–Winter 2026",
  title: "The Quiet Season",
  description: "Soft tailoring and long coats, cut for cold mornings in the city.",
  images: [
    { src: unsplash("1539109136881-3be0616acf4b", 2000), alt: "Woman in a pale blue coat in a city square" },
    { src: unsplash("1485462537746-965f33f7f6a7", 2000), alt: "Woman in a rose wool coat under a stone arcade" },
  ],
};

export const collections: Collection[] = [
  {
    slug: "women",
    title: "Women",
    description: "Romantic silhouettes and fluid tailoring.",
    image: unsplash("1581044777550-4cfa60707c03", 1200),
  },
  {
    slug: "men",
    title: "Men",
    description: "Sharp suiting for every hour of the day.",
    image: unsplash("1617137968427-85924c800a22", 1200),
  },
  {
    slug: "accessories",
    title: "Accessories",
    description: "Jewellery, watches and finishing touches.",
    image: unsplash("1566174053879-31528523f8ae", 1200),
  },
];

export const editorial = {
  banner: {
    eyebrow: "The Knitwear Edit",
    title: "Warmth, Considered",
    description: "Merino, cashmere and alpaca, knitted in small batches.",
    image: unsplash("1475180098004-ca77a66827be", 2400),
    alt: "Model in a colour-block knit sweater by a lake",
    href: "/collections/knitwear",
  },
  story: {
    eyebrow: "The Atelier",
    title: "Made slowly, by hand",
    body: [
      "Every piece begins in our workshop, where pattern-cutters and knitters work side by side on each season's collection.",
      "We choose natural fibres, finish seams by hand and produce in small runs, so what you wear is made to last well beyond a single season.",
    ],
    image: unsplash("1558769132-cb1aea458c5e", 1400),
    alt: "Rail of natural-fibre knitwear beside dried pampas grass",
    href: "/about",
  },
};

export const services = [
  { title: "Complimentary Shipping", body: "Free express delivery on every order." },
  { title: "Free Returns", body: "Return within 30 days, collected from your door." },
  { title: "Gift Wrapping", body: "Signature packaging with a handwritten note." },
  { title: "Client Services", body: "Advisors available seven days a week." },
];

export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: "Client Services",
    links: [
      { label: "Contact Us", href: "/contact" },
      { label: "Shipping", href: "/shipping" },
      { label: "Returns", href: "/returns" },
      { label: "FAQ", href: "/faq" },
    ],
  },
  {
    title: "The House",
    links: [
      { label: "About Atelier", href: "/about" },
      { label: "Craftsmanship", href: "/craftsmanship" },
      { label: "Sustainability", href: "/sustainability" },
      { label: "Careers", href: "/careers" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Sale", href: "/terms" },
      { label: "Cookie Settings", href: "/cookies" },
    ],
  },
];

export const shippingNote =
  "Complimentary express delivery in 2–4 working days. Free returns within 30 days.";
