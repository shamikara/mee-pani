"use client";

import { useEffect, useRef, useState } from "react";

type BloomData = {
  count: number;
  width: number;
  height: number;
  cuts: number[];
  /** Cumulative motion per frame (0…1): scroll maps to equal visual change, not clip time. */
  t: number[];
  /** Per frame: flower centre x, y (fractions of the frame) and flower width. */
  spot: [number, number, number][];
};

type Props = {
  id: string;
  /** Folder holding f000.webp… and bloom.json. */
  dir: string;
  alt: string;
  /** Which part of the frame to keep when cropped to fill the screen. */
  position: [number, number];
  positionNarrow?: [number, number];
  /** Bee size as a fraction of the flower's width. */
  beeScale: number;
  /** How far through the scroll the bee should be standing on the flower (0…1). */
  landAt: number;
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
 * The bloom: a tall section whose screen stays pinned while the clip plays frame by
 * frame with the scroll (neighbouring frames cross-faded, playback eased toward the
 * scroll so it glides). The bee's landing spot follows the flower in every frame.
 */
export function BloomSection(p: Props) {
  const box = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spotRef = useRef<HTMLSpanElement>(null);
  const [focus, setFocus] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    const spotEl = spotRef.current;
    if (!el || !cv || !spotEl) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let alive = true;
    let raf = 0;
    let data: BloomData | null = null;
    const imgs: (HTMLImageElement | null)[] = [];
    const narrow = window.matchMedia("(max-width: 760px)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shown = 0; // eased frame position (fractional)
    let geo = { ox: 0, oy: 0, dw: 1, dh: 1, w: 1, h: 1 };

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingQuality = "high";
      if (data) {
        const [px, py] = window.innerWidth < 760 && p.positionNarrow ? p.positionNarrow : p.position;
        const s = Math.max(w / data.width, h / data.height);
        const dw = data.width * s;
        const dh = data.height * s;
        geo = { ox: (w - dw) * px, oy: (h - dh) * py, dw, dh, w, h };
      }
      // The scroll position where the bee should stand on the open flower.
      const top = el.getBoundingClientRect().top + window.scrollY;
      setFocus(Math.round(top + (el.offsetHeight - window.innerHeight) * p.landAt));
    };

    // Scroll progress through the pinned part (0 at pin, 1 at release).
    const progress = () => {
      const r = el.getBoundingClientRect();
      const run = el.offsetHeight - window.innerHeight;
      return Math.min(1, Math.max(0, -r.top / Math.max(1, run)));
    };
    // Progress → fractional frame, through the motion curve.
    const frameAt = (q: number) => {
      const t = data!.t;
      let i = 0;
      while (i < t.length - 2 && t[i + 1] < q) i++;
      const f = (q - t[i]) / Math.max(1e-6, t[i + 1] - t[i]);
      return i + Math.min(1, Math.max(0, f));
    };
    const nearestLoaded = (i: number) => {
      for (let d = 0; d < imgs.length; d++) {
        if (imgs[i - d]?.complete && imgs[i - d]?.naturalWidth) return i - d;
        if (imgs[i + d]?.complete && imgs[i + d]?.naturalWidth) return i + d;
      }
      return -1;
    };

    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!data) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > window.innerHeight + 50) return;
      const target = frameAt(progress());
      shown = reduce ? target : shown + (target - shown) * 0.18;
      if (Math.abs(target - shown) < 0.002) shown = target;
      const step = narrow ? 2 : 1;
      const lo = Math.floor(shown / step) * step;
      const hi = Math.min(data.count - 1, lo + step);
      const a = nearestLoaded(lo);
      if (a < 0) return;
      const b = nearestLoaded(hi);
      const mix = hi === lo ? 0 : (shown - lo) / (hi - lo);
      const sa = data.spot[Math.floor(shown)];
      const sb = data.spot[Math.min(data.count - 1, Math.floor(shown) + 1)];
      const m = shown - Math.floor(shown);
      const sx = sa[0] + (sb[0] - sa[0]) * m;
      const sy = sa[1] + (sb[1] - sa[1]) * m;
      const sw = sa[2] + (sb[2] - sa[2]) * m;
      const { oy, dw, dh, w, h } = geo;
      let ox = geo.ox;
      // On a tall phone screen only a slice of the frame shows: keep the flower in it.
      if (window.innerWidth < 760 && dw > w) ox = Math.min(0, Math.max(w - dw, w * 0.5 - sx * dw));
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.drawImage(imgs[a]!, ox, oy, dw, dh);
      if (b >= 0 && b !== a && mix > 0.01) {
        ctx.globalAlpha = mix;
        ctx.drawImage(imgs[b]!, ox, oy, dw, dh);
        ctx.globalAlpha = 1;
      }
      // Landing spot on the flower, blended between the two frames.
      const bs = Math.max(18, sw * dw * p.beeScale);
      spotEl.style.left = `${ox + sx * dw - bs / 2}px`;
      spotEl.style.top = `${oy + sy * dh - bs / 2}px`;
      spotEl.style.width = spotEl.style.height = `${bs}px`;
      // The text bows out as the camera rises over the flower.
      const copy = el.querySelector<HTMLElement>(".bloom-copy");
      if (copy) copy.style.opacity = String(1 - smooth(0.55, 0.8, progress()));
    };

    fetch(`${p.dir}/bloom.json`)
      .then((r) => r.json())
      .then((d: BloomData) => {
        if (!alive) return;
        data = d;
        size();
        // Load the first frame first, then the rest in order (every other on phones).
        const step = narrow ? 2 : 1;
        const order: number[] = [];
        for (let i = 0; i < d.count; i += step) order.push(i);
        if (order[order.length - 1] !== d.count - 1) order.push(d.count - 1);
        let next = 0;
        const pump = () => {
          if (!alive || next >= order.length) return;
          const i = order[next++];
          const im = new Image();
          im.decoding = "async";
          im.onload = im.onerror = pump;
          im.src = `${p.dir}/f${String(i).padStart(3, "0")}.webp`;
          imgs[i] = im;
        };
        for (let k = 0; k < 4; k++) pump();
        draw();
      });
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [p.dir, p.position, p.positionNarrow, p.beeScale, p.landAt]);

  return (
    <section ref={box} className="bloom" id={p.id} aria-labelledby={`${p.id}-title`}>
      <div className="bloom-stick">
        <div className="bloom-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="bloom-poster"
            src={`${p.dir}/f000.webp`}
            alt={p.alt}
            style={{ objectPosition: `${p.position[0] * 100}% ${p.position[1] * 100}%`, ["--pos-narrow" as string]: p.positionNarrow ? `${p.positionNarrow[0] * 100}% ${p.positionNarrow[1] * 100}%` : undefined }}
          />
          <canvas ref={canvas} className="bloom-canvas" aria-hidden />
          <span
            ref={spotRef}
            className="bee-spot"
            data-bee="top"
            data-bee-turn={0.35}
            data-bee-focus={focus ?? undefined}
            data-bee-look={p.look ? JSON.stringify(p.look) : undefined}
            aria-hidden
          />
        </div>
        <div className="wrap chapter-copy bloom-copy">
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
