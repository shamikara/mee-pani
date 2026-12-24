import Image from "next/image";
import Link from "next/link";
import { HeroJar } from "@/components/HeroJar";
import { BeeLayer } from "@/components/BeeLayer";
import { StorySection } from "@/components/StorySection";
import { BloomSection } from "@/components/BloomSection";
import { chapters, sections } from "@/lib/story";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { products } from "@/lib/products";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-stage">
          <Image className="hero-still" src="/stills/hero.webp" alt="" fill sizes="100vw" priority aria-hidden />
          <HeroJar />
        </div>
        {/* Where the travelling bee hovers in the hero, beside the open jar. */}
        <span className="bee-spot hero-spot" data-bee="hover" aria-hidden />
        <div className="hero-shade" aria-hidden />
        <div className="wrap hero-copy">
          <p className="eyebrow">
            Wild honey · Sri Lanka <span className="eyebrow-tag">Concept</span>
          </p>
          <h1>
            Honey the way
            <br />
            <em>the forest</em> makes it.
          </h1>
          <p className="lede">Raw honey from wild hives in Sri Lanka&apos;s forests. Strained once through cloth, never heated, and jarred by hand.</p>
          <div className="hero-cta">
            <Link className="btn btn-light" href="/shop">
              Shop the honey
            </Link>
            <a className="link" href="#story">
              Follow the bee ↓
            </a>
          </div>
          <ul className="hero-facts" aria-label="What makes it different">
            <li>
              <b>0°</b> never heated
            </li>
            <li>
              <b>1×</b> strained, through cloth
            </li>
            <li>
              <b>100%</b> wild hives
            </li>
          </ul>
        </div>
      </section>

      <div className="story-flow" id="story">
        {sections.map((sec, i) => {
          const c = chapters[i];
          if ("kind" in sec && sec.kind === "bloom") {
            return <BloomSection key={sec.id} {...sec} kicker={c.kicker} title={c.title} text={c.text} index={i + 1} total={sections.length} />;
          }
          return (
            <StorySection key={sec.id} {...sec} kicker={c.kicker} title={c.title} text={c.text} index={i + 1} total={sections.length}>
              {sec.id === "jar" ? (
                <Link className="btn btn-light chapter-cta" href="/shop">
                  Taste the honey
                </Link>
              ) : null}
            </StorySection>
          );
        })}
      </div>
      <BeeLayer />

      <section className="section">
        <div className="wrap">
          <Reveal className="section-head">
            <p className="eyebrow">The pantry</p>
            <h2>
              Five ways to taste <em>the island</em>
            </h2>
            <Link className="link" href="/shop">
              See them all →
            </Link>
          </Reveal>
          <div className="grid">
            {products.slice(0, 3).map((p, i) => (
              <Reveal key={p.slug} delay={i * 90}>
                <ProductCard p={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section quote">
        <Reveal className="wrap narrow">
          <blockquote>
            &ldquo;We take only what the colony can spare, and we leave the rest of the comb for the bees. That&apos;s the whole method.&rdquo;
          </blockquote>
          <p className="cite">The Mee Pani honey hunters</p>
        </Reveal>
      </section>

      <section className="section">
        <div className="wrap split">
          <Reveal className="split-copy">
            <p className="eyebrow">Tasting room</p>
            <h2>
              Come taste it
              <br />
              <em>by the spoon</em>
            </h2>
            <p>Every Saturday morning we open the door in Kadawatha, set out every honey we have and a pot of black tea. Try them all before you choose.</p>
            <Link className="btn btn-ghost" href="/visit">
              Plan a visit
            </Link>
          </Reveal>
          <Reveal className="split-img" delay={120}>
            <Image src="/stills/trio.webp" alt="Three jars of Mee Pani honey in different shades of amber" width={1400} height={1000} sizes="(max-width: 900px) 92vw, 50vw" />
          </Reveal>
        </div>
      </section>
    </>
  );
}
