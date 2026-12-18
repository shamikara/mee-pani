import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductBuy } from "@/components/AddToCart";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { bySlug, products } from "@/lib/products";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[slug]">): Promise<Metadata> {
  const p = bySlug((await params).slug);
  if (!p) return {};
  return { title: p.name, description: p.short, openGraph: { images: [`/stills/${p.slug}.webp`] } };
}

export default async function ProductPage({ params }: PageProps<"/shop/[slug]">) {
  const p = bySlug((await params).slug);
  if (!p) notFound();
  const others = products.filter((x) => x.slug !== p.slug).slice(0, 3);
  return (
    <>
      <section className="section page-top">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/shop">Shop</Link> <span aria-hidden>/</span> <span aria-current="page">{p.name}</span>
          </nav>
          <ProductBuy p={p} />
        </div>
      </section>
      <section className="section band">
        <Reveal className="wrap trio">
          <div>
            <h3>Raw</h3>
            <p>Never heated, so the enzymes, pollen and flavour stay as the bees left them.</p>
          </div>
          <div>
            <h3>Strained once</h3>
            <p>Through cotton cloth, by gravity. Tiny flecks of wax are a good sign.</p>
          </div>
          <div>
            <h3>It may set</h3>
            <p>Raw honey can crystallise in the cool. Stand the jar in warm water and it softens again.</p>
          </div>
        </Reveal>
      </section>
      <section className="section">
        <div className="wrap">
          <Reveal className="section-head">
            <h2>
              You might <em>also like</em>
            </h2>
          </Reveal>
          <div className="grid">
            {others.map((o) => (
              <ProductCard key={o.slug} p={o} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
