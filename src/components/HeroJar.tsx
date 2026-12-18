"use client";

import { useEffect, useRef } from "react";
import { canvasFonts, fontsReady } from "./fonts";

/** The live hero: an open jar of honey, a dipper drizzling, a bee that follows your pointer. */
export function HeroJar() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    let api: { dispose: () => void } | null = null;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    Promise.all([import("./three/jar"), fontsReady()]).then(([{ createHeroView }]) => {
      if (!alive) return;
      try {
        api = createHeroView(el, { ...canvasFonts(), reduce });
        requestAnimationFrame(() => el.setAttribute("data-live", "1"));
      } catch {
        /* no WebGL: the still image behind stays visible */
      }
    });
    return () => {
      alive = false;
      api?.dispose();
    };
  }, []);
  return <canvas ref={ref} className="hero-canvas" role="img" aria-label="A jar of Mee Pani wild forest honey with a wooden dipper drizzling honey into it, a piece of honeycomb and a honey bee. Move your pointer and the bee follows." />;
}
