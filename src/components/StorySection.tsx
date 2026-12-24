"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { DepthPhoto } from "./DepthPhoto";

export type Spot = {
  /** Where the bee lands, as fractions of the picture (0,0 = top-left, before mirroring). */
  x: number;
  y: number;
  /** Bee size as a fraction of the displayed picture's width. */
  size: number;
  pose: "top" | "side" | "hover";
  turn?: number;
};

type Props = {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Which part of the picture to keep when it's cropped to fill the screen (fractions). */
  position: [number, number];
  /** On phones, which part to keep. */
  positionNarrow?: [number, number];
  mirror?: boolean;
  /** Optional depth map (bright = near) for the 2.5D zoom-and-look-around effect. */
  depth?: string;
  /** With a depth map: the flower's centre (the zoom pushes in on it) and how near the landing point is. */
  center?: [number, number];
  spotDepth?: number;
  spot: Spot;
  /** How the travelling bee should be lit and softened on this picture. */
  look?: Record<string, string | number>;
  kicker: string;
  title: string;
  text: string;
  index: number;
  total: number;
  children?: React.ReactNode;
};

/**
 * A full-screen story section: a picture that fills the screen with a slow
 * parallax, soft fades into the sections above and below, the chapter text,
 * and an invisible landing spot for the travelling bee placed exactly on the
 * picture, wherever the crop puts it.
 */
export function StorySection(p: Props) {
  const box = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLSpanElement>(null);
  const [depthReady, setDepthReady] = useState(false);
  const [spot, setSpot] = useState<{ left: number; top: number; size: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    const lay = layer.current;
    if (!el || !lay) return;
    const place = () => {
      const w = lay.clientWidth;
      const h = lay.clientHeight;
      const narrow = window.innerWidth < 760;
      const [px, py] = narrow && p.positionNarrow ? p.positionNarrow : p.position;
      // object-fit: cover maths.
      const s = Math.max(w / p.width, h / p.height);
      const dw = p.width * s;
      const dh = p.height * s;
      const ox = (w - dw) * px;
      const oy = (h - dh) * py;
      const fx = p.mirror ? 1 - p.spot.x : p.spot.x;
      setSpot({ left: ox + fx * dw, top: oy + p.spot.y * dh, size: p.spot.size * dw });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(lay);
    // Slow parallax: the picture (and its landing spot) drifts a little slower than the page.
    let raf = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onScroll = () => {
      if (reduce) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const mid = r.top + r.height / 2 - window.innerHeight / 2;
        lay.style.transform = `translate3d(0, ${(-mid * 0.12).toFixed(1)}px, 0)`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [p.width, p.height, p.position, p.positionNarrow, p.mirror, p.spot.x, p.spot.y, p.spot.size]);

  const [px, py] = p.position;
  return (
    <section ref={box} className="chapter" id={p.id} aria-labelledby={`${p.id}-title`}>
      <div className="chapter-media">
        <div ref={layer} className="chapter-layer">
          <Image
            src={p.src}
            alt={p.alt}
            fill
            sizes="100vw"
            className={`chapter-img${p.mirror ? " mirror" : ""}${depthReady ? " under-depth" : ""}`}
            style={{ objectPosition: `${px * 100}% ${py * 100}%`, ["--pos-narrow" as string]: p.positionNarrow ? `${p.positionNarrow[0] * 100}% ${p.positionNarrow[1] * 100}%` : undefined }}
          />
          {p.depth ? (
            <DepthPhoto
              src={p.src}
              depth={p.depth}
              width={p.width}
              height={p.height}
              position={p.position}
              positionNarrow={p.positionNarrow}
              mirror={p.mirror}
              spot={p.spot}
              center={p.center}
              spotDepth={p.spotDepth}
              section={box}
              spotEl={spotRef}
              onReady={() => setDepthReady(true)}
            />
          ) : null}
          {spot ? (
            <span
              ref={spotRef}
              className="bee-spot"
              data-bee={p.spot.pose}
              data-bee-turn={p.spot.turn ?? 0.3}
              data-bee-look={p.look ? JSON.stringify(p.look) : undefined}
              style={{ left: spot.left - spot.size / 2, top: spot.top - spot.size / 2, width: spot.size, height: spot.size }}
              aria-hidden
            />
          ) : null}
        </div>
      </div>
      <div className="wrap chapter-copy">
        <p className="eyebrow">
          {p.index} / {p.total} · {p.kicker}
        </p>
        <h2 id={`${p.id}-title`}>{p.title}</h2>
        <p className="chapter-text">{p.text}</p>
        {p.children}
      </div>
    </section>
  );
}
