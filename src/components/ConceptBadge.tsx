"use client";

import { useEffect, useState } from "react";
import { site } from "@/lib/site";

/** Always-visible "this is a concept" note. On phones it waits until you scroll so it never covers the hero buttons. */
export function ConceptBadge() {
  const [top, setTop] = useState(true);
  useEffect(() => {
    const on = () => setTop(window.scrollY < 320);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <a className={`concept${top ? " at-top" : ""}`} href={site.studioUrl} target="_blank" rel="noopener">
      A concept by <b>{site.studio}</b>
    </a>
  );
}
