import Link from "next/link";
import type { ReactNode } from "react";

/** Layout shared by the legal pages (/privacy, /terms): title, date, intro, sections and a way back. */
export function LegalDocument({
  title,
  updated,
  intro,
  backLabel,
  children,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  backLabel: string;
  children: ReactNode;
}) {
  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{updated}</p>
        <p>{intro}</p>
      </header>
      {children}
      <Link href="/" className="text-sm text-primary underline underline-offset-4">
        {backLabel}
      </Link>
    </article>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  const headingId = `legal-${id}`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2 text-muted-foreground">
      <h2 id={headingId} className="font-heading text-xl font-semibold text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Rich-text tags shared by the legal texts: `<email>`, `<privacy>` and `<terms>` links. */
export function legalLinks(contactEmail: string) {
  const linkClass = "text-primary underline underline-offset-4";
  return {
    email: (chunks: ReactNode) => (
      <a className={linkClass} href={`mailto:${contactEmail}`}>
        {chunks}
      </a>
    ),
    privacy: (chunks: ReactNode) => (
      <Link className={linkClass} href="/privacy">
        {chunks}
      </Link>
    ),
    terms: (chunks: ReactNode) => (
      <Link className={linkClass} href="/terms">
        {chunks}
      </Link>
    ),
    address: contactEmail,
  };
}

/** The noon UTC of an ISO date, so it formats as the same day in any time zone. */
export function legalDate(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00Z`);
}
