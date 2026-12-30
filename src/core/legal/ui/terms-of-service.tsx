import { getFormatter, getTranslations } from "next-intl/server";

import { LEGAL_CONTACT_EMAIL, LEGAL_CONTROLLER, TERMS_UPDATED_ON } from "../legal";
import { LegalDocument, legalDate, legalLinks, LegalSection } from "./legal-document";

const SECTIONS = [
  "access",
  "service",
  "content",
  "use",
  "termination",
  "liability",
  "law",
  "changes",
  "contact",
] as const;

/** The terms of service (/terms). Public: Google's OAuth consent screen links to them. */
export async function TermsOfService() {
  const t = await getTranslations("terms");
  const format = await getFormatter();
  const links = legalLinks(LEGAL_CONTACT_EMAIL);

  return (
    <LegalDocument
      title={t("title")}
      updated={t("updated", {
        date: format.dateTime(legalDate(TERMS_UPDATED_ON), { dateStyle: "long" }),
      })}
      intro={t.rich("intro", { ...links, controller: LEGAL_CONTROLLER })}
      backLabel={t("back")}
    >
      {SECTIONS.map((section) => (
        <LegalSection key={section} id={section} title={t(`${section}.title`)}>
          <p>{t.rich(`${section}.body`, links)}</p>
        </LegalSection>
      ))}
    </LegalDocument>
  );
}
