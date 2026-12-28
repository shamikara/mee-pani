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
  clear: () => void;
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
  const clear = useCallback(() => setLines([]), []);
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
    return { lines, count, total, open, setOpen, add, change, clear };
  }, [lines, open, add, change, clear]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCart = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
};

/** Delivery rules for the concept shop (sample numbers). */
export const FREE_DELIVERY = 5000;
export const DELIVERY_FEE = 450;

type Step = "basket" | "details" | "done";
type Order = { ref: string; name: string; city: string; pay: string; items: number; total: number };

export function CartDrawer() {
  const { lines, total, open, setOpen, change, clear } = useCart();
  const [step, setStep] = useState<Step>("basket");
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
  const close = () => {
    setOpen(false);
    // After a finished order, the next opening starts with the basket again.
    if (step === "done") window.setTimeout(() => setStep("basket"), 500);
  };
  const t = open ? 0 : -1;
  const delivery = total >= FREE_DELIVERY || total === 0 ? 0 : DELIVERY_FEE;
  const toFree = Math.max(0, FREE_DELIVERY - total);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const title = step === "details" ? "Delivery" : step === "done" ? "Thank you" : "Your basket";

  return (
    <div className={`drawer${open ? " open" : ""}`} aria-hidden={!open}>
      <button className="drawer-scrim" aria-label="Close basket" tabIndex={t} onClick={close} />
      <aside className="drawer-panel" role="dialog" aria-label={title}>
        <div className="drawer-head">
          {step === "details" ? (
            <button className="drawer-back" tabIndex={t} onClick={() => setStep("basket")} aria-label="Back to basket">
              ←
            </button>
          ) : null}
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Close" tabIndex={t} onClick={close}>
            ×
          </button>
        </div>

        {step === "done" && order ? (
          <div className="drawer-done">
            <div className="done-mark" aria-hidden>
              <svg viewBox="0 0 48 48" width="48" height="48"><path d="M14 25l7 7 13-15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            <p className="eyebrow">Order {order.ref}</p>
            <h3>Your honey is on its way, {order.name.split(" ")[0]}.</h3>
            <p>
              {order.items} {order.items === 1 ? "jar" : "jars"} to {order.city}, {order.pay === "cod" ? "paid in cash when it arrives" : "paid by card"}. Total {lkr(order.total)}.
            </p>
            <p className="drawer-note concept-note">Mee Pani is a concept by PulseCraft Labs: nothing was ordered or charged, and nothing you typed was sent anywhere.</p>
            <Link className="btn btn-full" href="/shop" tabIndex={t} onClick={close}>
              Keep browsing
            </Link>
          </div>
        ) : lines.length === 0 ? (
          <div className="drawer-empty">
            <p>Your basket is empty.</p>
            <Link className="btn" href="/shop" tabIndex={t} onClick={close}>
              Browse the honey
            </Link>
          </div>
        ) : step === "details" ? (
          <form
            className="form drawer-form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setOrder({
                ref: `MP-${Math.floor(10000 + Math.random() * 89999)}`,
                name: String(f.get("name") || "").trim() || "friend",
                city: String(f.get("city") || "").trim() || "you",
                pay: String(f.get("pay") || "cod"),
                items: count,
                total: total + delivery,
              });
              clear();
              setStep("done");
            }}
          >
            <div className="drawer-scroll">
              <label>
                Full name
                <input name="name" required autoComplete="name" tabIndex={t} />
              </label>
              <label>
                Phone
                <input name="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="07X XXX XXXX" tabIndex={t} />
              </label>
              <label>
                Address
                <input name="address" required autoComplete="street-address" tabIndex={t} />
              </label>
              <label>
                Town or city
                <input name="city" required autoComplete="address-level2" tabIndex={t} />
              </label>
              <fieldset className="pay">
                <legend>Payment</legend>
                <label className="pay-opt">
                  <input type="radio" name="pay" value="cod" defaultChecked tabIndex={t} />
                  <span>
                    <b>Cash on delivery</b>
                    <small>Pay the rider when your honey arrives.</small>
                  </span>
                </label>
                <label className="pay-opt">
                  <input type="radio" name="pay" value="card" tabIndex={t} />
                  <span>
                    <b>Card</b>
                    <small>Visa, Mastercard or Amex. No card details are asked for in this concept.</small>
                  </span>
                </label>
              </fieldset>
            </div>
            <div className="drawer-foot">
              <Totals total={total} delivery={delivery} />
              <button className="btn btn-full" type="submit" tabIndex={t}>
                Place order · {lkr(total + delivery)}
              </button>
              <p className="drawer-note">Concept checkout: nothing is sent or charged.</p>
            </div>
          </form>
        ) : (
          <>
            <div className={`free-bar${toFree === 0 ? " done" : ""}`}>
              <p>{toFree === 0 ? "Free island-wide delivery unlocked." : <>Add {lkr(toFree)} more for <b>free delivery</b>.</>}</p>
              <span aria-hidden>
                <i style={{ transform: `scaleX(${Math.min(1, total / FREE_DELIVERY)})` }} />
              </span>
            </div>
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
                      <button tabIndex={t} aria-label="One fewer" onClick={() => change(i, l.qty - 1)}>
                        −
                      </button>
                      <span>{l.qty}</span>
                      <button tabIndex={t} aria-label="One more" onClick={() => change(i, l.qty + 1)}>
                        +
                      </button>
                    </div>
                    <span className="drawer-price">{lkr(price * l.qty)}</span>
                  </li>
                );
              })}
            </ul>
            <div className="drawer-foot">
              <Totals total={total} delivery={delivery} />
              <button className="btn btn-full" tabIndex={t} onClick={() => setStep("details")}>
                Checkout
              </button>
              <p className="drawer-note">Island-wide delivery in 2 to 4 days. Cash on delivery available.</p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function Totals({ total, delivery }: { total: number; delivery: number }) {
  return (
    <dl className="drawer-sum">
      <div>
        <dt>Subtotal</dt>
        <dd>{lkr(total)}</dd>
      </div>
      <div>
        <dt>Delivery</dt>
        <dd>{delivery ? lkr(delivery) : "Free"}</dd>
      </div>
      <div className="drawer-grand">
        <dt>Total</dt>
        <dd>{lkr(total + delivery)}</dd>
      </div>
    </dl>
  );
}
