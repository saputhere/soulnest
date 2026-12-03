import type { ReactNode } from "react";
import type { LegalSection } from "@/content/legalContent";

interface LegalPageProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly updated: string;
  readonly sections: readonly LegalSection[];
  readonly back: ReactNode;
}

export function LegalPage({ eyebrow, title, updated, sections, back }: LegalPageProps) {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-3xl px-5 pb-20 pt-6 sm:pt-8">
        <nav aria-label="Legal" className="flex items-center justify-between">{back}</nav>

        <header className="mt-12">
          <p className="text-xs uppercase tracking-[0.3em] text-white/50">{eyebrow}</p>
          <h1 className="mt-3 font-serif text-4xl text-white sm:text-5xl">{title}</h1>
          <p className="mt-3 text-sm text-white/50">Last updated: {updated}</p>
        </header>

        <div className="mt-12 space-y-10">
          {sections.map((section) => (
            <section key={section.heading} aria-labelledby={`legal-${section.heading}`}>
              <h2 id={`legal-${section.heading}`} className="font-serif text-2xl text-white">
                {section.heading}
              </h2>
              <div className="mt-3 space-y-3 leading-relaxed text-white/70">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}