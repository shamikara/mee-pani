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
    src: "/story/lily.jpg",
    depth: "/story/lily-depth.png",
    alt: "A pink water lily bud opening on a calm pond among lily pads",
    width: 2400,
    height: 1600,
    position: [0.5, 0.55] as [number, number],
    positionNarrow: [0.66, 0.5] as [number, number],
    // The bee stands on top of the bud, in profile (the photo is taken low across the water).
    spot: { x: 0.658, y: 0.532, size: 0.05, pose: "side" as const, turn: 0.35 },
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
  },
];
