/** Reads the self-hosted font families (set by next/font on <html>) for drawing on canvas. */
export function canvasFonts() {
  const s = getComputedStyle(document.documentElement);
  return {
    serif: s.getPropertyValue("--font-serif").trim() || "Georgia, serif",
    sans: s.getPropertyValue("--font-sans").trim() || "system-ui, sans-serif",
  };
}

/** Waits for web fonts so canvas text (jar labels) uses them. */
export const fontsReady = () => (document.fonts ? document.fonts.ready.then(() => undefined) : Promise.resolve());
