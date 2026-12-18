"use client";

import { useEffect, useRef } from "react";
import { canvasFonts, fontsReady } from "./fonts";
import type { createProductView } from "./three/jar";

/** A closed jar on a slow turntable. Drag to turn it. */
export function ProductJar({ name, colour, weight, still = false }: { name: string; colour: string; weight: string; still?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<ReturnType<typeof createProductView> | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    Promise.all([import("./three/jar"), fontsReady()]).then(([{ createProductView }]) => {
      if (!alive) return;
      try {
        api.current = createProductView(el, { ...canvasFonts(), product: name, weight, honey: colour, reduce, still });
        if (still) requestAnimationFrame(() => el.setAttribute("data-ready", "1"));
      } catch {
        /* no WebGL: the still image behind stays visible */
      }
    });
    return () => {
      alive = false;
      api.current?.dispose();
    };
    // Built once per product; weight changes update the label below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, colour, still]);
  useEffect(() => {
    api.current?.jar.setLabel(name, weight);
    api.current?.render();
  }, [name, weight]);
  return <canvas ref={ref} className="product-canvas" role="img" aria-label={`3D jar of Mee Pani ${name}. Drag to turn it.`} />;
}
