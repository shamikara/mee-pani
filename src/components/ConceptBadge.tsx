"use client";

import { useEffect, useState } from "react";
import { site } from "@/lib/site";

/**
 * Always-visible "this is a concept" note. On phones it waits until you scroll so it
 * never covers the hero buttons, sits small in the corner, and steps aside at the
 * footer, which carries the same credit.
 */
export function ConceptBadge() {
  const [top, setTop] = useState(true);
  const [atFoot, setAtFoot] = useState(false);
  useEffect(() => {
    const on = () => setTop(window.scrollY < 320);
    on();
    window.addEventListener("scroll", on, { passive: true });
    const foot = document.querySelector("footer");
    const io = foot ? new IntersectionObserver(([e]) => setAtFoot(e.isIntersecting)) : null;
    if (foot && io) io.observe(foot);
    return () => {
      window.removeEventListener("scroll", on);
      io?.disconnect();
    };
  }, []);
  return (
    <a className={`concept${top ? " at-top" : ""}${atFoot ? " at-foot" : ""}`} href={site.studioUrl} target="_blank" rel="noopener">
      A concept by <b>{site.studio}</b>
    </a>
  );
}
