"use client";

import { useEffect, useRef, useState } from "react";

type Track = {
  fps: number;
  count: number;
  width: number;
  height: number;
  /** Per video frame: flower centre x, y (fractions of the frame) and flower width. */
  spot: [number, number, number][];
};

type Props = {
  id: string;
  /** Folder holding bloom.mp4, bloom.webm, first.webp, last.webp and track.json. */
  dir: string;
  alt: string;
  /** Which part of the frame to keep when cropped to fill the screen. */
  position: [number, number];
  /** Bee size as a fraction of the flower's width. */
  beeScale: number;
  look?: Record<string, string | number>;
  kicker: string;
  title: string;
  text: string;
  index: number;
  total: number;
};

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The bloom. The screen pins, and once it's reached the film plays forward on its own,
 * once, until the flower is open (it never scrubs, so there's no half-faded frame to stop
 * on). Scrolling on while it plays speeds it up so it's always open before the section
 * moves on. Only going back to the top resets it, out of sight. When it's open, the
 * landing spot is marked ready and the travelling bee flies in; it follows the flower.
 */
export function BloomSection(p: Props) {
  const box = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const spotRef = useRef<HTMLSpanElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<{ from: number; focus: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    const v = video.current;
    const spotEl = spotRef.current;
    if (!el || !v || !spotEl) return;
    let alive = true;
    let raf = 0;
    let track: Track | null = null;
    let state: "idle" | "playing" | "open" = "idle";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const measure = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const vh = window.innerHeight;
      // from: below this scroll the bee belongs to the hero; focus: where the pin releases.
      setMarks({ from: Math.round(top - vh * 0.5), focus: Math.round(top + el.offsetHeight - vh) });
    };
    const progress = () => {
      const r = el.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / Math.max(1, el.offsetHeight - window.innerHeight)));
    };
    const open = () => {
      state = "open";
      spotEl.dataset.beeReady = "1";
      el.classList.add("is-open");
    };
    const reset = () => {
      state = "idle";
      v.pause();
      v.playbackRate = 1;
      try {
        v.currentTime = 0;
      } catch {}
      delete spotEl.dataset.beeReady;
      el.classList.remove("is-open");
    };
    v.addEventListener("ended", open);

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Back at the top (the bloom out of sight below): get ready to play again.
      if (r.top > vh * 0.9) {
        if (state !== "idle") reset();
        return;
      }
      if (r.bottom < 0) return;
      const q = progress();
      // Start once the screen has nearly pinned.
      if (state === "idle" && r.top < vh * 0.15) {
        if (reduce) {
          try {
            v.currentTime = v.duration || 0;
          } catch {}
          open();
        } else {
          state = "playing";
          v.play().catch(() => open());
        }
      }
      if (state === "playing" && v.duration) {
        // Keep ahead of the scroll: the film must finish by ~80% of the pin.
        const need = Math.min(1, q / 0.8);
        const have = v.currentTime / v.duration;
        v.playbackRate = need > have + 0.04 ? Math.min(3, 1 + (need - have) * 6) : 1;
        if (q > 0.97) {
          v.pause();
          try {
            v.currentTime = v.duration;
          } catch {}
          open();
        }
      }
      if (copyRef.current) copyRef.current.style.opacity = String(1 - smooth(0.15, 0.6, state === "idle" ? 0 : v.currentTime / (v.duration || 1)));

      // Crop and landing spot follow the flower in the frame on screen.
      if (!track) return;
      const f = Math.min(track.count - 1, Math.max(0, v.currentTime * track.fps));
      const a = track.spot[Math.floor(f)];
      const b = track.spot[Math.min(track.count - 1, Math.floor(f) + 1)];
      const m = f - Math.floor(f);
      const sx = a[0] + (b[0] - a[0]) * m;
      const sy = a[1] + (b[1] - a[1]) * m;
      const sw = a[2] + (b[2] - a[2]) * m;
      const w = v.clientWidth;
      const h = v.clientHeight;
      const s = Math.max(w / track.width, h / track.height);
      const dw = track.width * s;
      const dh = track.height * s;
      let ox = (w - dw) * p.position[0];
      const oy = (h - dh) * p.position[1];
      // A tall phone screen shows only a slice of the frame: keep the flower in it.
      if (dw - w > 2) {
        ox = Math.min(0, Math.max(w - dw, w * 0.5 - sx * dw));
        v.style.objectPosition = `${((ox / (w - dw)) * 100).toFixed(2)}% ${p.position[1] * 100}%`;
      }
      const bs = Math.max(18, sw * dw * p.beeScale);
      spotEl.style.left = `${ox + sx * dw - bs / 2}px`;
      spotEl.style.top = `${oy + sy * dh - bs / 2}px`;
      spotEl.style.width = spotEl.style.height = `${bs}px`;
    };

    fetch(`${p.dir}/track.json`)
      .then((r) => r.json())
      .then((t: Track) => {
        if (alive) track = t;
      });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    tick();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      v.removeEventListener("ended", open);
    };
  }, [p.dir, p.position, p.beeScale]);

  return (
    <section ref={box} className="bloom" id={p.id} aria-labelledby={`${p.id}-title`}>
      <div className="bloom-stick">
        <div className="bloom-media">
          <video
            ref={video}
            className="bloom-video"
            muted
            playsInline
            preload="auto"
            poster={`${p.dir}/first.webp`}
            aria-label={p.alt}
            style={{ objectPosition: `${p.position[0] * 100}% ${p.position[1] * 100}%` }}
          >
            <source src={`${p.dir}/bloom.webm`} type="video/webm" />
            <source src={`${p.dir}/bloom.mp4`} type="video/mp4" />
          </video>
          <span
            ref={spotRef}
            className="bee-spot"
            data-bee="top"
            data-bee-turn={0.35}
            data-bee-gate=""
            data-bee-gate-from={marks?.from}
            data-bee-focus={marks?.focus}
            data-bee-look={p.look ? JSON.stringify(p.look) : undefined}
            aria-hidden
          />
        </div>
        <div ref={copyRef} className="wrap chapter-copy bloom-copy">
          <p className="eyebrow">
            {p.index} / {p.total} · {p.kicker}
          </p>
          <h2 id={`${p.id}-title`}>{p.title}</h2>
          <p className="chapter-text">{p.text}</p>
        </div>
      </div>
    </section>
  );
}
