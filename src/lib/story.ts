/** The scroll story on the home page: one chapter per stop on the bee's journey. */
export const chapters = [
  {
    kicker: "Nectar",
    title: "It starts with a flower",
    text: "A forager bee visits up to a hundred flowers on one trip, sipping nectar through a tongue that works like a straw.",
    bg: "#eef0dc",
  },
  {
    kicker: "The flight home",
    title: "Back to a wild hive",
    text: "With her honey stomach full, she flies home to a wild colony hanging high in a forest tree.",
    bg: "#dfe5cb",
  },
  {
    kicker: "Into the comb",
    title: "Nectar becomes honey",
    text: "House bees pass it mouth to mouth and fan it with their wings until it thickens, then seal each cell with wax.",
    bg: "#f1ddb0",
  },
  {
    kicker: "Into your jar",
    title: "Strained once, jarred by hand",
    text: "We take only the spare comb, strain it once through cloth and pour it straight into the jar. Nothing added, nothing heated.",
    bg: "#ecc98a",
  },
] as const;

/**
 * The garden photograph that opens the story. `focus` is the centre of the flower the
 * camera zooms into (fractions of the photo, 0,0 = top-left); `radius` is that flower's
 * radius as a fraction of the photo's width. If the file is missing, chapter 1 falls
 * back to the 3D frangipani branch.
 */
export const gardenPhoto = {
  src: "/story/garden.jpg",
  focus: [0.347, 0.641] as [number, number],
  radius: 0.092,
  credit: "Garden photo: Tracy Brower on Unsplash",
};

/**
 * The home page's flowing story: one full-screen picture per chapter, and where on
 * each picture the travelling bee lands (fractions of the picture, before mirroring).
 */
export const sections = [
  {
    id: "flower",
    kind: "bloom" as const,
    dir: "/story/bloom",
    alt: "A pink water lily opening on a misty pond, seen from the water and then from above",
    position: [0.5, 0.5] as [number, number],
    positionNarrow: [0.66, 0.5] as [number, number],
    // The bee is about a fifth of the open flower's width, and lands as it finishes opening.
    beeScale: 0.2,
    landAt: 0.92,
    // Soft, cool pond light from above.
    look: { sun: "#eef0f4", sunI: 1.3, sky: "#e6ebf0", ground: "#2c3532", amb: 1.3, exp: 0.95, blur: 0.5, sat: 0.85, con: 0.9, shadow: 0.4 },
  },
  {
    id: "hive",
    src: "/sections/hive.webp",
    alt: "A wild honeycomb hanging from a branch in a sunlit forest",
    width: 1920,
    height: 1080,
    position: [0.5, 0.5] as [number, number],
    positionNarrow: [0.67, 0.5] as [number, number],
    spot: { x: 0.669, y: 0.578, size: 0.045, pose: "top" as const, turn: -0.4 },
    // Deep forest shade with warm light behind.
    look: { sun: "#ffd29a", sunI: 1.6, sky: "#d9e2c4", ground: "#2a3418", amb: 0.85, exp: 0.92, blur: 0.35, sat: 0.9, con: 0.95, shadow: 0.5 },
  },
  {
    id: "comb",
    src: "/sections/comb.webp",
    alt: "A slab of honeycomb glowing with honey, against the forest",
    width: 1920,
    height: 1080,
    position: [0.5, 0.5] as [number, number],
    positionNarrow: [0.67, 0.5] as [number, number],
    spot: { x: 0.666, y: 0.461, size: 0.045, pose: "top" as const, turn: 0.6 },
    // Lit by the glowing comb: warm and golden.
    look: { sun: "#ffc06a", sunI: 2.0, sky: "#ffe2b4", ground: "#5a3a10", amb: 1.0, exp: 1.0, blur: 0.3, sat: 1.0, con: 0.97, shadow: 0.45 },
  },
  {
    id: "jar",
    src: "/sections/jar.webp",
    alt: "A jar of Mee Pani wild forest honey on a tree stump with frangipani",
    width: 1920,
    height: 1080,
    position: [0.5, 0.5] as [number, number],
    positionNarrow: [0.68, 0.5] as [number, number],
    spot: { x: 0.675, y: 0.236, size: 0.05, pose: "side" as const, turn: 0.35 },
    // Sunlit forest, like the hero.
    look: { sun: "#ffe2b0", sunI: 2.3, sky: "#fff1d6", ground: "#4a5a2a", amb: 0.9, exp: 1.0, blur: 0.25, sat: 0.97, con: 0.97, shadow: 0.45 },
  },
];
