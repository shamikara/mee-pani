import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "Visit", description: "Visit the Mee Pani tasting room or get in touch." };

export default function Visit() {
  return (
    <section className="section page-top">
      <div className="wrap split split-top">
        <Reveal className="split-copy">
          <p className="eyebrow">Visit</p>
          <h1>
            The <em>tasting room</em>
          </h1>
          <p className="lede">A small room above the honey store, with a long table, every honey we have open, and tea on the stove.</p>
          <dl className="visit">
            <div>
              <dt>Where</dt>
              <dd>Kandy Road, Kadawatha</dd>
            </div>
            <div>
              <dt>When</dt>
              <dd>Saturdays, 8 am to 1 pm</dd>
            </div>
            <div>
              <dt>Tastings</dt>
              <dd>Free, about 30 minutes. Groups of six or more, please book.</dd>
            </div>
          </dl>
          <p className="small">This is sample content: Mee Pani is a concept, and there is no tasting room.</p>
        </Reveal>
        <Reveal className="form-card" delay={120}>
          <h2>Write to us</h2>
          <ContactForm />
        </Reveal>
      </div>
    </section>
  );
}
