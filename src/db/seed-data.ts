// Catalogue seed for `npm run db:seed`: the storefront's original sample products.
// Images are Unsplash photos chosen to show no third-party branding; extra
// gallery shots are focal-point crops of the same photo.

import type { ProductImage, ProductSize } from "@/lib/product-types";

export type SeedCategory = { slug: string; name: string };

export type SeedProduct = {
  slug: string;
  name: string;
  categorySlug: string;
  priceCents: number;
  color: string;
  badge?: string;
  description: string;
  details: string[];
  images: ProductImage[];
  sizes: ProductSize[];
  stockQuantity: number;
};

export const seedCategories: SeedCategory[] = [
  { slug: "knitwear", name: "Knitwear" },
  { slug: "outerwear", name: "Outerwear" },
  { slug: "ready-to-wear", name: "Ready-to-wear" },
  { slug: "bags", name: "Bags" },
  { slug: "shoes", name: "Shoes" },
  { slug: "watches", name: "Watches" },
];

type Crop = { x: number; y: number; zoom: number };

function photo(id: string, width: number, crop?: Crop) {
  const focal = crop
    ? `&crop=focalpoint&fp-x=${crop.x}&fp-y=${crop.y}&fp-z=${crop.zoom}`
    : "";
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop${focal}&w=${width}&q=80`;
}

/** Full shot, a medium crop and a close-up from one source photo. */
function gallery(id: string, name: string, medium: Crop, detail: Crop): ProductImage[] {
  return [
    { src: photo(id, 1400), alt: name },
    { src: photo(id, 1200, medium), alt: `${name}, closer view` },
    { src: photo(id, 1200, detail), alt: `${name}, detail` },
  ];
}

const apparel = (unavailable: string[] = []): ProductSize[] =>
  ["XS", "S", "M", "L", "XL"].map((label) => ({ label, available: !unavailable.includes(label) }));

const shoes = (unavailable: string[] = []): ProductSize[] =>
  ["36", "37", "38", "39", "40", "41"].map((label) => ({
    label,
    available: !unavailable.includes(label),
  }));

const oneSize = (available = true): ProductSize[] => [{ label: "One Size", available }];


export const seedProducts: SeedProduct[] = [
  {
    slug: "fringed-knit-poncho",
    name: "Fringed Knit Poncho",
    categorySlug: "knitwear",
    priceCents: 690_00,
    color: "Ivory",
    badge: "New",
    description:
      "An open-stitch poncho knitted from a soft cotton and linen blend, finished with a hand-knotted fringe along the hem. Light enough to layer over a slip dress or a fine-gauge knit.",
    details: [
      "70% cotton, 30% linen",
      "Open-stitch knit with hand-knotted fringe",
      "V-neckline, relaxed oversized fit",
      "Hand wash cold, dry flat",
      "Made in Portugal",
    ],
    images: gallery(
      "1434389677669-e08b4cac3105",
      "Fringed Knit Poncho",
      { x: 0.5, y: 0.45, zoom: 1.4 },
      { x: 0.5, y: 0.75, zoom: 2.2 },
    ),
    sizes: apparel(["XL"]),
    stockQuantity: 12,
  },
  {
    slug: "cropped-nylon-bomber",
    name: "Cropped Nylon Bomber",
    categorySlug: "outerwear",
    priceCents: 1150_00,
    color: "Terracotta",
    description:
      "A cropped bomber in lightweight technical nylon with a subtle sheen. Ribbed trims at the collar, cuffs and hem keep the shape clean, and a sleeve pocket adds a utilitarian note.",
    details: [
      "100% recycled polyamide; lining 100% cupro",
      "Two-way front zip",
      "Utility pocket on left sleeve",
      "Dry clean only",
      "Made in Italy",
    ],
    images: gallery(
      "1591047139829-d91aecb6caea",
      "Cropped Nylon Bomber",
      { x: 0.45, y: 0.5, zoom: 1.4 },
      { x: 0.45, y: 0.35, zoom: 2.4 },
    ),
    sizes: apparel(),
    stockQuantity: 12,
  },
  {
    slug: "leather-biker-jacket",
    name: "Leather Biker Jacket",
    categorySlug: "outerwear",
    priceCents: 2400_00,
    color: "Black",
    badge: "New",
    description:
      "Our biker jacket is cut from supple lambskin that softens with wear. The asymmetric zip, notched lapels and belted hem follow the classic line, sharpened with slim sleeves and polished silver-tone hardware.",
    details: [
      "100% lambskin leather; lining 100% viscose",
      "Asymmetric front zip with zipped cuffs",
      "Three exterior zip pockets",
      "Specialist leather clean",
      "Made in Italy",
    ],
    images: gallery(
      "1521223890158-f9f7c3d5d504",
      "Leather Biker Jacket",
      { x: 0.5, y: 0.35, zoom: 1.4 },
      { x: 0.3, y: 0.45, zoom: 2.2 },
    ),
    sizes: apparel(["XS", "L", "XL"]),
    stockQuantity: 2,
  },
  {
    slug: "pleated-jogger-trousers",
    name: "Pleated Jogger Trousers",
    categorySlug: "ready-to-wear",
    priceCents: 780_00,
    color: "Blush",
    description:
      "Fluid satin trousers with front pleats, patch pockets and elasticated cuffs. The high, gathered waist and relaxed leg make them as easy with sandals as with a tailored jacket.",
    details: [
      "100% silk satin",
      "High elasticated waist with front pleats",
      "Patch pockets, elasticated ankle cuffs",
      "Dry clean only",
      "Made in Italy",
    ],
    images: gallery(
      "1594633312681-425c7b97ccd1",
      "Pleated Jogger Trousers",
      { x: 0.5, y: 0.4, zoom: 1.4 },
      { x: 0.5, y: 0.3, zoom: 2 },
    ),
    sizes: apparel(["XS"]),
    stockQuantity: 12,
  },
  {
    slug: "top-handle-leather-bag",
    name: "Top Handle Leather Bag",
    categorySlug: "bags",
    priceCents: 2650_00,
    color: "Scarlet",
    badge: "Exclusive",
    description:
      "A structured top-handle bag in polished calf leather, closed with a sculpted metal clasp. Inside, a suede-lined compartment holds the essentials; a detachable strap lets it be worn across the body.",
    details: [
      "100% calf leather; suede lining",
      "Palladium-finish hardware",
      "Detachable, adjustable shoulder strap",
      "W 24 × H 18 × D 10 cm",
      "Made in Italy",
    ],
    images: gallery(
      "1584917865442-de89df76afd3",
      "Top Handle Leather Bag",
      { x: 0.5, y: 0.5, zoom: 1.4 },
      { x: 0.5, y: 0.45, zoom: 2.2 },
    ),
    sizes: oneSize(),
    stockQuantity: 1,
  },
  {
    slug: "printed-satin-pumps",
    name: "Printed Satin Pumps",
    categorySlug: "shoes",
    priceCents: 890_00,
    color: "Cobalt Floral",
    description:
      "Pointed pumps covered in a floral-printed satin and set on a slender 100 mm heel. Leather-lined and cushioned underfoot for evenings that run late.",
    details: [
      "Upper: 100% silk satin; lining: leather",
      "Heel height 100 mm",
      "Leather sole",
      "Made in Italy",
    ],
    images: gallery(
      "1543163521-1bf539c55dd2",
      "Printed Satin Pumps",
      { x: 0.5, y: 0.5, zoom: 1.4 },
      { x: 0.5, y: 0.6, zoom: 2 },
    ),
    sizes: shoes(["36", "37", "38", "39", "40", "41"]),
    stockQuantity: 0,
  },
  {
    slug: "belted-wool-wrap-coat",
    name: "Belted Wool Wrap Coat",
    categorySlug: "outerwear",
    priceCents: 1890_00,
    color: "Camel",
    description:
      "A softly structured wrap coat in double-faced camel wool, cut with wide notched lapels and closed with a self-tie belt. Unlined, so it drapes close to the body and layers easily over knitwear.",
    details: [
      "90% virgin wool, 10% cashmere",
      "Double-faced construction, unlined",
      "Self-tie belt with belt loops",
      "Dry clean only",
      "Made in Italy",
    ],
    images: gallery(
      "1539533018447-63fcce2678e3",
      "Belted Wool Wrap Coat",
      { x: 0.5, y: 0.4, zoom: 1.4 },
      { x: 0.55, y: 0.35, zoom: 2.2 },
    ),
    sizes: apparel(["XS"]),
    stockQuantity: 12,
  },
  {
    slug: "minimal-leather-strap-watch",
    name: "Minimal Leather Strap Watch",
    categorySlug: "watches",
    priceCents: 1300_00,
    color: "Rose Gold / Taupe",
    description:
      "A slim 36 mm case with a clean white dial and fine baton hands, worn on a soft nubuck leather strap. Swiss quartz movement keeps it light and accurate.",
    details: [
      "Rose gold-plated stainless steel case, 36 mm",
      "Sapphire crystal, water resistant to 30 m",
      "Swiss quartz movement",
      "Nubuck leather strap with pin buckle",
      "Two-year warranty",
    ],
    images: gallery(
      "1524592094714-0f0654e20314",
      "Minimal Leather Strap Watch",
      { x: 0.55, y: 0.5, zoom: 1.4 },
      { x: 0.55, y: 0.5, zoom: 2.2 },
    ),
    sizes: oneSize(),
    stockQuantity: 12,
  },
];

export type SeedCollection = {
  slug: string;
  name: string;
  description: string;
  /** Product slugs, in display order. */
  products: string[];
};

// Curated collections behind the Women, Men, Accessories and Gifts links. Their slugs
// must not clash with category slugs: both are served at /collections/<slug>.
export const seedCollections: SeedCollection[] = [
  {
    slug: "women",
    name: "Women",
    description: "Romantic silhouettes and fluid tailoring.",
    products: [
      "belted-wool-wrap-coat",
      "fringed-knit-poncho",
      "pleated-jogger-trousers",
      "printed-satin-pumps",
      "top-handle-leather-bag",
    ],
  },
  {
    slug: "men",
    name: "Men",
    description: "Sharp outerwear and quiet essentials for every hour of the day.",
    products: ["leather-biker-jacket", "cropped-nylon-bomber", "minimal-leather-strap-watch"],
  },
  {
    slug: "accessories",
    name: "Accessories",
    description: "Leather goods, watches and finishing touches.",
    products: ["top-handle-leather-bag", "minimal-leather-strap-watch"],
  },
  {
    slug: "gifts",
    name: "Gifts",
    description: "Pieces chosen to be given, wrapped in our signature packaging.",
    products: ["minimal-leather-strap-watch", "top-handle-leather-bag", "fringed-knit-poncho"],
  },
];
