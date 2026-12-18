"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { bySlug, lkr } from "@/lib/products";

type Line = { slug: string; size: string; qty: number };
type Cart = {
  lines: Line[];
  count: number;
  total: number;
  open: boolean;
  setOpen: (o: boolean) => void;
  add: (slug: string, size: string, qty?: number) => void;
  change: (i: number, qty: number) => void;
};

const Ctx = createContext<Cart | null>(null);
const KEY = "mee-pani-cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [open, setOpen] = useState(false);

  // Remember the basket in this browser only.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring saved state once on mount
      if (Array.isArray(saved)) setLines(saved.filter((l) => bySlug(l.slug)));
    } catch {
      /* storage unavailable */
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      /* storage unavailable */
    }
  }, [lines]);

  const add = useCallback((slug: string, size: string, qty = 1) => {
    setLines((ls) => {
      const i = ls.findIndex((l) => l.slug === slug && l.size === size);
      if (i < 0) return [...ls, { slug, size, qty }];
      const next = [...ls];
      next[i] = { ...next[i], qty: next[i].qty + qty };
      return next;
    });
    setOpen(true);
  }, []);
  const change = useCallback((i: number, qty: number) => setLines((ls) => (qty <= 0 ? ls.filter((_, n) => n !== i) : ls.map((l, n) => (n === i ? { ...l, qty } : l)))), []);

  const value = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const l of lines) {
      const p = bySlug(l.slug);
      const price = p?.sizes.find((s) => s.label === l.size)?.price ?? 0;
      count += l.qty;
      total += price * l.qty;
    }
    return { lines, count, total, open, setOpen, add, change };
  }, [lines, open, add, change]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCart = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
};

export function CartDrawer() {
  const { lines, total, open, setOpen, change } = useCart();
  const [placed, setPlaced] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
  return (
    <div className={`drawer${open ? " open" : ""}`} aria-hidden={!open}>
      <button className="drawer-scrim" aria-label="Close basket" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} />
      <aside className="drawer-panel" role="dialog" aria-label="Your basket">
        <div className="drawer-head">
          <h2>Your basket</h2>
          <button className="icon-btn" aria-label="Close basket" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
            ×
          </button>
        </div>
        {lines.length === 0 ? (
          <div className="drawer-empty">
            <p>Your basket is empty.</p>
            <Link className="btn" href="/shop" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
              Browse the honey
            </Link>
          </div>
        ) : (
          <>
            <ul className="drawer-lines">
              {lines.map((l, i) => {
                const p = bySlug(l.slug)!;
                const price = p.sizes.find((s) => s.label === l.size)?.price ?? 0;
                return (
                  <li key={l.slug + l.size}>
                    <span className="drawer-swatch" style={{ background: p.colour }} aria-hidden />
                    <div>
                      <b>{p.name}</b>
                      <small>{l.size}</small>
                    </div>
                    <div className="qty" role="group" aria-label={`Quantity of ${p.name}`}>
                      <button tabIndex={open ? 0 : -1} aria-label="One fewer" onClick={() => change(i, l.qty - 1)}>
                        −
                      </button>
                      <span>{l.qty}</span>
                      <button tabIndex={open ? 0 : -1} aria-label="One more" onClick={() => change(i, l.qty + 1)}>
                        +
                      </button>
                    </div>
                    <span className="drawer-price">{lkr(price * l.qty)}</span>
                  </li>
                );
              })}
            </ul>
            <div className="drawer-foot">
              <p className="drawer-total">
                <span>Subtotal</span>
                <b>{lkr(total)}</b>
              </p>
              <button className="btn btn-full" tabIndex={open ? 0 : -1} onClick={() => setPlaced(true)}>
                Checkout
              </button>
              {placed ? (
                <p className="drawer-note" role="status">
                  Mee Pani is a concept by PulseCraft Labs, so there&apos;s no real checkout. Thanks for trying it.
                </p>
              ) : (
                <p className="drawer-note">Island-wide delivery in 2 to 4 days.</p>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
