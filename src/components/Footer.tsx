import Link from "next/link";
import { nav, site } from "@/lib/site";
import { products } from "@/lib/products";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <p className="footer-logo">Mee Pani</p>
          <p className="footer-line">Wild honey from Sri Lanka, strained once and jarred by hand.</p>
        </div>
        <div>
          <h3>Honey</h3>
          <ul>
            {products.map((p) => (
              <li key={p.slug}>
                <Link href={`/shop/${p.slug}`}>{p.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Mee Pani</h3>
          <ul>
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href}>{n.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Tasting room</h3>
          <p>Kandy Road, Kadawatha</p>
          <p>Saturdays, 8 am to 1 pm</p>
        </div>
      </div>
      <div className="wrap footer-base">
        <p>
          A concept website by{" "}
          <a href={site.studioUrl} target="_blank" rel="noopener">
            {site.studio}
          </a>
          . Mee Pani is not a real company; products, prices and places are sample content.
        </p>
        <p>
          3D models from Sketchfab: bee by LasquetiSpice, honey dipper by grove4069, honeycomb by RISDNaturelab, wild hive by fujisan (CC BY 4.0);
          hibiscus by ffishAsia-and-floraZia (CC0). Forest light from Poly Haven (CC0).
        </p>
      </div>
    </footer>
  );
}
