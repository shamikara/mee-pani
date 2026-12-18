"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { nav } from "@/lib/site";
import { useCart } from "./Cart";

export function Nav() {
  const { count, setOpen } = useCart();
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`nav${solid ? " solid" : path === "/" ? " on-dark" : ""}`}>
      <div className="wrap nav-row">
        <Link href="/" className="logo" onClick={() => setMenu(false)}>
          Mee&nbsp;Pani
        </Link>
        <nav aria-label="Main" className={`nav-links${menu ? " open" : ""}`}>
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={path.startsWith(n.href) ? "page" : undefined} onClick={() => setMenu(false)}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="nav-actions">
          <button className="basket" onClick={() => setOpen(true)} aria-label={`Basket, ${count} item${count === 1 ? "" : "s"}`}>
            Basket <span>{count}</span>
          </button>
          <button className="menu-btn" aria-expanded={menu} aria-label="Menu" onClick={() => setMenu((m) => !m)}>
            <i />
            <i />
          </button>
        </div>
      </div>
    </header>
  );
}
