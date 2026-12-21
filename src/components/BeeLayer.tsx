"use client";

import { useEffect, useRef } from "react";

/** The see-through layer the travelling bee flies on, over the whole page. */
export function BeeLayer() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    let api: { dispose: () => void } | null = null;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./three/travelBee").then(({ createTravelBee }) => {
      if (!alive) return;
      try {
        api = createTravelBee(el, reduce);
      } catch {
        /* no WebGL: the page works without the bee */
      }
    });
    return () => {
      alive = false;
      api?.dispose();
    };
  }, []);
  return <canvas ref={ref} className="bee-layer" aria-hidden />;
}
