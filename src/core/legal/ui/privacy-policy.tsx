import { getFormatter, getTranslations } from "next-intl/server";

import { LEGAL_CONTACT_EMAIL, LEGAL_CONTROLLER, PRIVACY_UPDATED_ON } from "../legal";
import { LegalDocument, legalDate, legalLinks, LegalSection } from "./legal-document";

const SECTIONS = [
  "data",
  "google",
  "use",
  "storage",
  "cookies",
  "retention",
  "rights",
  "changes",
  "contact",
] as const;
const DATA_ITEMS = ["account", "google", "preferences", "content"] as const;

/** The privacy policy (/privacy). Public: Google's OAuth consent screen links to it. */
export async function PrivacyPolicy() {
  const t = await getTranslations("privacy");
  const format = await getFormatter();
  const links = legalLinks(LEGAL_CONTACT_EMAIL);

  return (
    <LegalDocument
      title={t("title")}
      updated={t("updated", {
        date: format.dateTime(legalDate(PRIVACY_UPDATED_ON), { dateStyle: "long" }),
      })}
      intro={t.rich("intro", { ...links, controller: LEGAL_CONTROLLER })}
      backLabel={t("back")}
    >
      {SECTIONS.map((section) => (
        <LegalSection key={section} id={section} title={t(`${section}.title`)}>
          <p>{t.rich(`${section}.body`, links)}</p>
          {section === "data" ? (
            <ul className="list-disc pl-6">
              {DATA_ITEMS.map((item) => (
                <li key={item}>{t(`data.items.${item}`)}</li>
              ))}
            </ul>
          ) : null}
        </LegalSection>
      ))}
    </LegalDocument>
  );
}
