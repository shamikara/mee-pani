"use client";

import { useEffect, useRef, useState } from "react";
import { chapters } from "@/lib/story";
import { canvasFonts, fontsReady } from "./fonts";
import { whenNear } from "./three/whenNear";
import type { createStory } from "./three/story";

/** Pinned scroll story: flower → hive → comb → jar. */
export function HoneyStory() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<ReturnType<typeof createStory> | null>(null);
  const [step, setStep] = useState(0);
  const [p, setP] = useState(0);

  useEffect(() => {
    const el = canvas.current;
    const sec = section.current;
    if (!el || !sec) return;
    let alive = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = sec.getBoundingClientRect();
        const prog = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
        setP(prog);
        setStep(Math.min(chapters.length - 1, Math.floor(prog * chapters.length * 0.999)));
        api.current?.setProgress(prog);
      });
    };
    const cancel = whenNear(el, () => {
      Promise.all([import("./three/story"), fontsReady()]).then(([{ createStory }]) => {
        if (!alive) return;
        try {
          api.current = createStory(el, canvasFonts(), reduce);
          onScroll();
        } catch {
          /* no WebGL: the chapter text still tells the story */
        }
      });
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      alive = false;
      cancel();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      api.current?.dispose();
    };
  }, []);

  const c = chapters[step];
  return (
    <section ref={section} className="story" id="story" style={{ "--story-bg": c.bg } as React.CSSProperties}>
      <div className="story-stage">
        <canvas ref={canvas} className="story-canvas" role="img" aria-label="A bee flies over a cosmos garden and lands on a flower to sip nectar, flies to a wild hive, the comb fills with honey and the honey pours into a Mee Pani jar." />
        <div className="wrap story-copy">
          <p className="eyebrow">
            {step + 1} / {chapters.length} · {c.kicker}
          </p>
          <h2 key={c.title}>{c.title}</h2>
          <p key={c.text} className="story-text">
            {c.text}
          </p>
          <ol className="story-dots" aria-hidden>
            {chapters.map((x, i) => (
              <li key={x.title} className={i === step ? "on" : i < step ? "done" : ""} />
            ))}
          </ol>
        </div>
        <div className="story-bar" aria-hidden>
          <span style={{ transform: `scaleX(${p})` }} />
        </div>
      </div>
    </section>
  );
}
