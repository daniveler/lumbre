import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";

import { PRIVACY_CONTACT_EMAIL, PRIVACY_CONTROLLER, PRIVACY_UPDATED_ON } from "../privacy";

const SECTIONS = [
  "data",
  "google",
  "use",
  "storage",
  "cookies",
  "retention",
  "rights",
  "changes",
] as const;
const DATA_ITEMS = ["account", "google", "preferences", "content"] as const;

/** The privacy policy (/privacy). Public: Google's OAuth consent screen links to it. */
export async function PrivacyPolicy() {
  const t = await getTranslations("privacy");
  const format = await getFormatter();
  const email = (chunks: React.ReactNode) => (
    <a
      className="text-primary underline underline-offset-4"
      href={`mailto:${PRIVACY_CONTACT_EMAIL}`}
    >
      {chunks}
    </a>
  );

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("updated", {
            date: format.dateTime(new Date(`${PRIVACY_UPDATED_ON}T12:00:00Z`), {
              dateStyle: "long",
            }),
          })}
        </p>
        <p>{t("intro", { controller: PRIVACY_CONTROLLER })}</p>
      </header>

      {SECTIONS.map((section) => (
        <section
          key={section}
          aria-labelledby={`privacy-${section}`}
          className="flex flex-col gap-2"
        >
          <h2 id={`privacy-${section}`} className="font-heading text-xl font-semibold">
            {t(`${section}.title`)}
          </h2>
          <p className="text-muted-foreground">
            {t.rich(`${section}.body`, { email, address: PRIVACY_CONTACT_EMAIL })}
          </p>
          {section === "data" ? (
            <ul className="list-disc pl-6 text-muted-foreground">
              {DATA_ITEMS.map((item) => (
                <li key={item}>{t(`data.items.${item}`)}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}

      <section aria-labelledby="privacy-contact" className="flex flex-col gap-2">
        <h2 id="privacy-contact" className="font-heading text-xl font-semibold">
          {t("contact.title")}
        </h2>
        <p className="text-muted-foreground">
          {t.rich("contact.body", { email, address: PRIVACY_CONTACT_EMAIL })}
        </p>
      </section>

      <Link href="/" className="text-sm text-primary underline underline-offset-4">
        {t("back")}
      </Link>
    </article>
  );
}
