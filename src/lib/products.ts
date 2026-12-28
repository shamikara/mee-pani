// Mee Pani is a concept brand: products, origins and prices are sample content.

export type Product = {
  slug: string;
  name: string;
  kind: string;
  short: string;
  text: string;
  /** Honey colour in the 3D jar. */
  colour: string;
  origin: string;
  season: string;
  notes: string[];
  pairs: string[];
  /** Flavour profile, 1 to 5: how sweet, how deep/dark, how floral. */
  profile: { sweet: number; depth: number; floral: number };
  sizes: { label: string; price: number }[];
};

export const products: Product[] = [
  {
    slug: "wild-forest-honey",
    name: "Wild Forest Honey",
    kind: "Raw honey",
    short: "Dark, floral and gently smoky, from wild hives in the dry-zone forest.",
    text: "Gathered from wild colonies high in the trees of Sri Lanka's dry-zone forests, where bees forage on hundreds of wildflowers. Every season tastes a little different. Strained once through cloth, never heated.",
    colour: "#b8610a",
    origin: "Wild hives, dry-zone forest",
    season: "Harvested March to May",
    notes: ["Floral", "Dark caramel", "Gently smoky"],
    pairs: ["Buffalo curd", "Warm hoppers", "Black tea"],
    profile: { sweet: 3, depth: 4, floral: 4 },
    sizes: [
      { label: "250 g", price: 1900 },
      { label: "500 g", price: 3400 },
    ],
  },
  {
    slug: "kithul-treacle",
    name: "Kithul Treacle",
    kind: "Palm treacle",
    short: "Not honey at all: kithul palm sap, slow-boiled to a deep caramel syrup.",
    text: "Tappers climb the kithul palm at dawn to collect its sweet sap, which is boiled down over a wood fire the same day. Rich, dark and a little bitter, it is the classic partner for buffalo curd.",
    colour: "#5a2606",
    origin: "Kithul palms, Sabaragamuwa hills",
    season: "Tapped all year",
    notes: ["Toffee", "Molasses", "Earthy"],
    pairs: ["Buffalo curd", "Pancakes", "Coffee"],
    profile: { sweet: 4, depth: 5, floral: 1 },
    sizes: [
      { label: "350 ml", price: 1600 },
      { label: "750 ml", price: 2900 },
    ],
  },
  {
    slug: "coconut-blossom-honey",
    name: "Coconut Blossom Honey",
    kind: "Raw honey",
    short: "Pale and buttery, from hives kept among coconut groves on the west coast.",
    text: "Our partner beekeepers keep hives under the palms, where bees work the creamy coconut flowers. The result is light, smooth and mild enough for a child's first spoonful.",
    colour: "#dc9a1e",
    origin: "Coconut groves, western coast",
    season: "Harvested twice a year",
    notes: ["Buttery", "Mild", "Light floral"],
    pairs: ["Toast and butter", "Yoghurt", "Green tea"],
    profile: { sweet: 4, depth: 1, floral: 3 },
    sizes: [
      { label: "250 g", price: 1700 },
      { label: "500 g", price: 2900 },
    ],
  },
  {
    slug: "cinnamon-wild-honey",
    name: "Cinnamon Wild Honey",
    kind: "Infused honey",
    short: "Wild forest honey folded with true Ceylon cinnamon from the south coast.",
    text: "We stir finely ground Ceylon cinnamon into our wild forest honey and let it rest for a week. Warm and sweet, it turns a cup of tea or a bowl of porridge into something special.",
    colour: "#9c4a0c",
    origin: "Wild honey and Ceylon cinnamon",
    season: "Made in small batches",
    notes: ["Warm spice", "Sweet", "Woody"],
    pairs: ["Porridge", "Milk tea", "Roasted pumpkin"],
    profile: { sweet: 3, depth: 4, floral: 2 },
    sizes: [
      { label: "250 g", price: 2100 },
      { label: "500 g", price: 3700 },
    ],
  },
  {
    slug: "raw-comb-honey",
    name: "Raw Comb Honey",
    kind: "Honeycomb",
    short: "A piece of wild comb in its own honey, just as the bees left it.",
    text: "A hand-cut piece of capped comb sits in each jar, surrounded by the honey that dripped from it. Chew the wax or spread it straight onto warm bread.",
    colour: "#cc840f",
    origin: "Wild hives, dry-zone forest",
    season: "Limited, after each harvest",
    notes: ["Waxy", "Floral", "Chewy comb"],
    pairs: ["Cheese board", "Warm bread", "Fresh fruit"],
    profile: { sweet: 3, depth: 3, floral: 4 },
    sizes: [{ label: "300 g", price: 4600 }],
  },
];

export const lkr = (n: number) => `LKR ${n.toLocaleString("en-US")}`;
export const bySlug = (slug: string) => products.find((p) => p.slug === slug);
