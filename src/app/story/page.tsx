import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "Our story", description: "How Mee Pani honey is found, gathered and jarred." };

const steps = [
  { n: "01", t: "Finding the hive", d: "Our hunters walk the forest edge at first light, following foraging bees back to colonies in hollow trees and rock faces." },
  { n: "02", t: "Taking only the spare", d: "Smoke from damp coconut husk calms the bees. We cut away the outer honey comb only, never the brood, and the colony carries on." },
  { n: "03", t: "Strained by gravity", d: "Back home, the comb is crushed by hand and left to drip through cotton cloth overnight. No pumps, no heat." },
  { n: "04", t: "Jarred the same week", d: "Each jar is filled, sealed and labelled by hand, with the forest and the month it came from." },
];

export default function Story() {
  return (
    <>
      <section className="section page-top">
        <div className="wrap narrow">
          <Reveal className="page-head center">
            <p className="eyebrow">Our story</p>
            <h1>
              Mee pani,
              <br />
              <em>the bees&apos; syrup</em>
            </h1>
            <p className="lede">In Sinhala, honey is mee pani: <em>mee</em> for the bee, and <em>pani</em> for a thick sweet syrup, the same word as in kithul pani. It&apos;s an old word for an old food, and we try to make it the old way: from wild hives, by hand, with nothing added.</p>
          </Reveal>
        </div>
      </section>
      <section className="section">
        <Reveal className="wrap wide-img">
          <Image src="/stills/trio.webp" alt="Three jars of Mee Pani honey" width={1400} height={1000} sizes="92vw" />
        </Reveal>
      </section>
      <section className="section">
        <div className="wrap steps">
          {steps.map((s, i) => (
            <Reveal key={s.n} className="step" delay={(i % 2) * 100}>
              <span className="step-n">{s.n}</span>
              <h2>{s.t}</h2>
              <p>{s.d}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="section quote">
        <Reveal className="wrap narrow">
          <blockquote>&ldquo;Every jar tastes of one forest, in one season. That&apos;s the point.&rdquo;</blockquote>
          <Link className="btn" href="/shop">
            Taste the honey
          </Link>
        </Reveal>
      </section>
    </>
  );
}
