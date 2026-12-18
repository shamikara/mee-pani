import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { products } from "@/lib/products";

export const metadata: Metadata = { title: "Shop", description: "Raw wild honey, comb honey and kithul treacle from Sri Lanka." };

export default function Shop() {
  return (
    <section className="section page-top">
      <div className="wrap">
        <Reveal className="page-head">
          <p className="eyebrow">Shop</p>
          <h1>
            The <em>pantry</em>
          </h1>
          <p className="lede">Four wild honeys and one palm treacle. Each changes a little from season to season, because the flowers do.</p>
        </Reveal>
        <div className="grid">
          {products.map((p, i) => (
            <Reveal key={p.slug} delay={(i % 3) * 90}>
              <ProductCard p={p} priority={i < 3} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
