import Image from "next/image";
import Link from "next/link";
import { lkr, type Product } from "@/lib/products";

export function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  return (
    <Link href={`/shop/${p.slug}`} className="card" style={{ "--honey": p.colour } as React.CSSProperties}>
      <div className="card-img">
        <Image src={`/stills/${p.slug}.webp`} alt={`A jar of Mee Pani ${p.name}`} width={900} height={1125} sizes="(max-width: 700px) 90vw, (max-width: 1100px) 45vw, 30vw" priority={priority} />
      </div>
      <div className="card-body">
        <p className="eyebrow">{p.kind}</p>
        <h3>{p.name}</h3>
        <p>{p.short}</p>
        <p className="card-price">From {lkr(Math.min(...p.sizes.map((s) => s.price)))}</p>
      </div>
    </Link>
  );
}
