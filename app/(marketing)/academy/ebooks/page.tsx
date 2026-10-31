import Image from "next/image";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { ButtonLink, buttonStyles } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Academy eBooks | Download the Artispreneur Course Collection",
  description:
    "Download the Artispreneur Academy courses as eBooks: the complete 129-page collection or one book per section — business setup, legal and rights, brand and catalogue, release and marketing.",
  path: "/academy/ebooks",
});

interface Ebook {
  file: string;
  cover: string;
  kicker: string;
  title: string;
  blurb: string;
  pages: number;
  courses: string;
}

const EBOOKS: Ebook[] = [
  {
    file: "artispreneur-courses-ebook.pdf",
    cover: "/downloads/covers/complete-collection.png",
    kicker: "The complete collection",
    title: "The Artispreneur Academy: The Complete Course Collection",
    blurb:
      "All 17 Academy courses in one book. Business setup, legal and rights, brand and catalogue, release and marketing — the whole playbook for the business of music.",
    pages: 129,
    courses: "17 courses",
  },
  {
    file: "artispreneur-academy-business-setup.pdf",
    cover: "/downloads/covers/business-setup.png",
    kicker: "Part I",
    title: "Business Setup",
    blurb:
      "Form your LLC or corporation, get your EIN, open a business bank account, handle your business taxes, and run the operation with a CRM.",
    pages: 40,
    courses: "5 courses",
  },
  {
    file: "artispreneur-academy-legal-rights.pdf",
    cover: "/downloads/covers/legal-rights.png",
    kicker: "Part II",
    title: "Legal & Rights",
    blurb:
      "Copyright your music, trademark your name, register with your PRO, and license your work the right way so every use gets paid.",
    pages: 44,
    courses: "5 courses",
  },
  {
    file: "artispreneur-academy-brand-catalogue.pdf",
    cover: "/downloads/covers/brand-catalogue.png",
    kicker: "Part III",
    title: "Brand & Catalogue",
    blurb:
      "Brand yourself as an artist and build a music catalogue that is organized, protected, and ready to earn.",
    pages: 18,
    courses: "2 courses",
  },
  {
    file: "artispreneur-academy-release-marketing.pdf",
    cover: "/downloads/covers/release-marketing.png",
    kicker: "Part IV",
    title: "Release & Marketing",
    blurb:
      "Distribute your music, land blogs and playlists, network the industry, and promote your own shows like a professional.",
    pages: 38,
    courses: "5 courses",
  },
];

const card = "rounded-ap border border-line bg-card p-6 shadow-ap";

export default function AcademyEbooksPage() {
  const [featured, ...sections] = EBOOKS;
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Artispreneur Academy eBooks",
          itemListElement: EBOOKS.map((e, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absoluteUrl(`/downloads/${e.file}`),
            name: e.title,
          })),
        }}
      />
      <SectionHeading
        eyebrow="Academy eBooks"
        title="Take the Academy with you."
        sub="Every Academy course, compiled into downloadable eBooks. Grab the complete collection or one book per section — free to download, yours to keep."
        className="mb-10"
      />

      {/* Featured: the complete collection */}
      <section className={`${card} mb-10`}>
        <div className="flex flex-col gap-8 md:flex-row">
          <div className="shrink-0">
            <Image
              src={featured.cover}
              alt={`${featured.title} cover`}
              width={468}
              height={606}
              className="w-44 rounded-md border border-line shadow-ap md:w-52"
            />
          </div>
          <div className="flex flex-1 flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              {featured.kicker}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink">
              {featured.title}
            </h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
              {featured.blurb}
            </p>
            <p className="mt-4 text-sm font-medium text-ink-soft">
              {featured.pages} pages &middot; {featured.courses} &middot; by Patrick
              Diamitani
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`/downloads/${featured.file}`}
                download
                className={buttonStyles("primary", "lg")}
              >
                Download the complete collection
              </a>
              <ButtonLink href="/academy" variant="secondary" size="lg">
                Browse the courses
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* One book per section */}
      <h2 className="font-display text-2xl font-bold text-ink">
        Or take one section at a time
      </h2>
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map((e) => (
          <article key={e.file} className={`${card} flex flex-col`}>
            <Image
              src={e.cover}
              alt={`${e.title} cover`}
              width={468}
              height={606}
              className="mx-auto w-36 rounded-md border border-line shadow-ap"
            />
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              {e.kicker}
            </p>
            <h3 className="mt-2 font-display text-xl font-bold text-ink">
              {e.title}
            </h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
              {e.blurb}
            </p>
            <p className="mt-4 text-xs font-medium text-ink-soft">
              {e.pages} pages &middot; {e.courses}
            </p>
            <a
              href={`/downloads/${e.file}`}
              download
              className={buttonStyles("primary", "md", "mt-4 w-full")}
            >
              Download PDF
            </a>
          </article>
        ))}
      </div>

      <section className="mt-12 rounded-ap border border-line bg-elevated p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              Articles
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink">
              Prefer to read online?
            </h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
              Every course is also a free in-depth article in the Academy
              article library — with tutorials and music business news
              joining soon.
            </p>
          </div>
          <ButtonLink href="/academy/articles" size="lg" className="shrink-0">
            Browse the articles
          </ButtonLink>
        </div>
      </section>

      <p className="mt-10 text-sm leading-relaxed text-ink-soft">
        Educational notice: these books are educational material, not legal, tax,
        or financial advice. Verify current requirements with official sources
        and a qualified professional. Want the interactive version with video
        lessons, quizzes, and certificates?{" "}
        <a href="/academy" className="font-semibold text-brand hover:underline">
          Start the Academy free
        </a>
        .
      </p>
    </div>
  );
}
