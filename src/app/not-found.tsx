import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section page-top">
      <div className="wrap narrow page-head center">
        <p className="eyebrow">404</p>
        <h1>
          This comb is <em>empty</em>
        </h1>
        <p className="lede">We couldn&apos;t find that page.</p>
        <Link className="btn" href="/">
          Back home
        </Link>
      </div>
    </section>
  );
}
