import "./society.css";
import "./how.css";
import type { Metadata } from "next";
import Link from "next/link";
import { clipImages, site } from "@/lib/content";
import { Pill } from "@/components/graphic/Pill";
import { SocietyCard } from "@/components/SocietyCard";
import { Spotlight } from "@/components/graphic/Spotlight";
import { SocietyHow } from "@/components/SocietyHow";
import { SocietyFaq } from "@/components/SocietyFaq";

export const metadata: Metadata = {
  title: "The ŚOLE Society",
  description: site.society.sub,
  alternates: { canonical: "/society/" },
};

export default function SocietyPage() {
  return (
    <Spotlight as="main" className="socpage">
      <header className="split-head container soc-header">
        <div>
          <p className="label">Loyalty</p>
          <h1 className="cond cond-xl">
            <span className="soc-title-line">
              {site.society.title.replace(/ Society\.$/, "")} <Pill image={clipImages.pills.latte} eager />
            </span>
            <span className="soc-title-line tone-sand">Society.</span>
          </h1>
        </div>
        <p className="page-sub split-intro">{site.society.sub}</p>
      </header>

      <section className="container" aria-label="Your card">
        <SocietyCard />
      </section>

      <section className="soc-more container" aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="h2">
          {site.society.howTitle}
        </h2>
        <SocietyHow />
        <SocietyFaq />

        <p className="note soc-terms">
          Proposed programme. Terms to be confirmed with ŚOLE. Placing a demo order from the{" "}
          <Link href="/menu/" className="text-link">
            menu
          </Link>{" "}
          adds a stamp too.
        </p>
      </section>
    </Spotlight>
  );
}
