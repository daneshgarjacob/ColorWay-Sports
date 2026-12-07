import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { PUBLISHER_SCHEMA, SITE } from "@/lib/articleMeta";

// Editorial Standards & Corrections (DRAFT 12/7, for the owner to review).
// Not linked from the nav, footer or About page yet. Suggested links once
// approved: Footer navLinks (next to About) and the About page's "Who Writes
// This" section. Keep every claim here true to how the site actually works.

const PATH = "/editorial-standards";
const TITLE = "Editorial Standards And Corrections";
const DESCRIPTION =
  "How ColorWay Sports confirms what teams wore, how we label expected versus confirmed uniforms, where our images come from, and how to report an error.";

export const metadata: Metadata = {
  title: `${TITLE} – ColorWay Sports`,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PATH, type: "website" },
};

const H2 = "text-[24px] font-extrabold text-black mb-3 tracking-[-0.01em]";

export default function EditorialStandardsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${SITE}${PATH}`,
    url: `${SITE}${PATH}`,
    name: TITLE,
    description: DESCRIPTION,
    isPartOf: { "@type": "WebSite", name: "ColorWay Sports", url: SITE },
    publisher: PUBLISHER_SCHEMA,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header />
      <main className="max-w-[760px] mx-auto px-5 py-14">
        <p className="text-[12px] uppercase tracking-[0.2em] text-[#8A8F98] font-medium mb-3">How We Work</p>
        <h1 className="text-4xl md:text-5xl font-extrabold text-black tracking-[-0.02em] mb-6">
          Editorial Standards And <span className="text-orange">Corrections</span>
        </h1>

        <div className="space-y-10 text-[18px] leading-[1.75] text-foreground">
          <p>
            ColorWay Sports covers what teams wear: jerseys, helmets, logos, courts and the stories behind them. Readers
            use our pages to know what their team will wear tonight, so getting the details right comes first. This page
            explains how we check our facts and what we do when we get something wrong.
          </p>

          <section>
            <h2 className={H2}>How We Confirm What Teams Wore</h2>
            <p className="mb-3">We log a uniform as worn only when one of these shows it:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>The team&apos;s own announcement or social post (for example a team&apos;s &quot;uniform reveal&quot; post on game day).</li>
              <li>A league or team uniform schedule published before the season.</li>
              <li>Photos or video from the game itself.</li>
            </ul>
            <p className="mt-3">
              We record the helmet, jersey and pants (or the full kit) as separate details, and we describe them by their
              colors as well as their official names, because that is how fans search for them. Where a team&apos;s
              own name for a jersey differs from a common nickname, we use the team&apos;s wording.
            </p>
          </section>

          <section>
            <h2 className={H2}>Expected Versus Confirmed</h2>
            <p>
              Before a game, we often know what a team is likely to wear from its schedule or its pattern this season. We
              label that clearly as expected and not yet confirmed. Once the team posts its uniform or the game is
              played, the label changes to confirmed and we name the source. We never present a guess as a confirmed
              uniform, and we do not say something has &quot;not been announced&quot; without first checking the
              team&apos;s own channels.
            </p>
          </section>

          <section>
            <h2 className={H2}>Sourcing</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                We prefer primary sources: teams, leagues, schools, governing bodies and the designers and makers
                themselves. Then established news outlets.
              </li>
              <li>Historical claims (when a logo was introduced, why a team wears a color) are dated and linked to the source we used.</li>
              <li>We do not treat fan wikis, forums or unsourced image collections as proof on their own.</li>
              <li>Grades and rankings are opinion and are labeled as our take. Facts in the same story are held to the same sourcing rules as any news item.</li>
            </ul>
          </section>

          <section>
            <h2 className={H2}>Images</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                We use photos that are public domain or published under an open license (such as Creative Commons) and
                credit the photographer and license under the image.
              </li>
              <li>When a team or league shows a uniform in its own post, we embed that post rather than copying the image.</li>
              <li>Official team and league media are credited to the team or league that released them.</li>
              <li>
                We do not present drawings, mockups or generated images as real photos. Graphics we make ourselves are
                clearly our own.
              </li>
              <li>
                Team logos and uniforms belong to their teams and leagues. If you own an image we use and want it credited
                differently or removed, contact us and we will act on it promptly.
              </li>
            </ul>
          </section>

          <section>
            <h2 className={H2}>Corrections</h2>
            <p className="mb-3">
              When we get a fact wrong, we fix it as soon as we confirm the error. A correction of substance (a wrong
              uniform, score, date or name) is noted in the story itself, saying what was wrong and what is right, and the
              story&apos;s Updated date changes. We do not quietly rewrite a grade or a factual claim to hide a mistake.
            </p>
            <p>
              Uniform logs on our trackers and team schedule pages are updated game by game. If a log was wrong, the entry
              is corrected and marked as a correction where readers will see it.
            </p>
          </section>

          <section>
            <h2 className={H2}>Report An Error</h2>
            <p>
              Spotted a mistake, or have a photo that shows what a team actually wore? Use our{" "}
              <Link prefetch={false} href="/contact" className="text-orange font-semibold hover:underline">
                contact form
              </Link>{" "}
              or email{" "}
              <a href="mailto:jake@colorwaysports.com" className="text-orange font-semibold hover:underline">
                jake@colorwaysports.com
              </a>
              . Please include the page link and what should change. We read every message.
            </p>
          </section>

          <section>
            <h2 className={H2}>Who Is Responsible</h2>
            <p>
              Stories are written and edited by{" "}
              <Link prefetch={false} href="/authors/jake-daneshgar" className="text-orange font-semibold hover:underline">
                Jake Daneshgar
              </Link>
              , founder and editor in chief. Running uniform logs are kept by the{" "}
              <Link prefetch={false} href="/authors/colorway-sports-staff" className="text-orange font-semibold hover:underline">
                ColorWay Sports tracking desk
              </Link>
              . Some stories contain affiliate links; we may earn a commission on a purchase, and that never decides a
              grade or what we cover. See our{" "}
              <Link prefetch={false} href="/terms" className="text-orange font-semibold hover:underline">
                terms
              </Link>{" "}
              for details.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
