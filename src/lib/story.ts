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
