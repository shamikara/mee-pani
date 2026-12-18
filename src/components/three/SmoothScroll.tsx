"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

/** Soft, inertia-based scrolling for the concept pages. Off for people who prefer reduced motion. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;
    const before = html.style.scrollBehavior;
    // The studio site sets smooth anchor scrolling in CSS; Lenis handles that itself.
    html.style.scrollBehavior = "auto";
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.09, wheelMultiplier: 0.9 });
    return () => {
      lenis.destroy();
      html.style.scrollBehavior = before;
    };
  }, []);
  return null;
}
