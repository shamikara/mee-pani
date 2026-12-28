"use client";

import { useState } from "react";
import { lkr, type Product } from "@/lib/products";
import { useCart } from "./Cart";
import { ProductJar } from "./ProductJar";

/** Product page hero: live jar on the left, size, quantity and add-to-basket on the right. */
export function ProductBuy({ p }: { p: Product }) {
  const { add } = useCart();
  const [size, setSize] = useState(p.sizes[p.sizes.length - 1].label);
  const [qty, setQty] = useState(1);
  const price = p.sizes.find((s) => s.label === size)?.price ?? 0;
  return (
    <div className="pdp">
      <div className="pdp-stage" style={{ "--honey": p.colour } as React.CSSProperties}>
        <ProductJar name={p.name} colour={p.colour} weight={size} />
        <p className="hint">Drag to turn the jar</p>
      </div>
      <div className="pdp-info">
        <p className="eyebrow">{p.kind}</p>
        <h1>{p.name}</h1>
        <p className="pdp-lede">{p.text}</p>
        <p className="pdp-price">{lkr(price)}</p>
        <fieldset className="sizes">
          <legend>Size</legend>
          {p.sizes.map((s) => (
            <button key={s.label} type="button" aria-pressed={size === s.label} onClick={() => setSize(s.label)}>
              {s.label}
            </button>
          ))}
        </fieldset>
        <div className="buy-row">
          <div className="qty qty-lg" role="group" aria-label="Quantity">
            <button aria-label="One fewer" onClick={() => setQty((q) => Math.max(1, q - 1))}>
              −
            </button>
            <span>{qty}</span>
            <button aria-label="One more" onClick={() => setQty((q) => q + 1)}>
              +
            </button>
          </div>
          <button className="btn btn-grow" onClick={() => add(p.slug, size, qty)}>
            Add to basket · {lkr(price * qty)}
          </button>
        </div>
        <div className="profile" aria-label="Flavour profile">
          {([
            ["Sweetness", p.profile.sweet],
            ["Depth", p.profile.depth],
            ["Floral", p.profile.floral],
          ] as const).map(([label, v]) => (
            <div key={label} className="profile-row">
              <span>{label}</span>
              <span className="profile-dots" role="img" aria-label={`${label}: ${v} out of 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <i key={n} className={n <= v ? "on" : ""} />
                ))}
              </span>
            </div>
          ))}
        </div>
        <dl className="facts">
          <div>
            <dt>From</dt>
            <dd>{p.origin}</dd>
          </div>
          <div>
            <dt>Season</dt>
            <dd>{p.season}</dd>
          </div>
          <div>
            <dt>Tastes of</dt>
            <dd>{p.notes.join(", ")}</dd>
          </div>
          <div>
            <dt>Try it with</dt>
            <dd>{p.pairs.join(", ")}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
