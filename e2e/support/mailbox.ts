import { expect } from "@playwright/test";

import { localSupabase } from "./local-supabase";

type MailpitSummary = { ID: string; Subject: string };
type MailpitMessage = { Subject: string; HTML: string };

/** Waits for the newest email sent to `to` in the local stack's Mailpit and returns it. */
export async function latestEmailTo(to: string): Promise<MailpitMessage> {
  const query = new URLSearchParams({ query: `to:"${to}"` });
  let newest: MailpitSummary | undefined;
  await expect
    .poll(
      async () => {
        const response = await fetch(`${localSupabase.mailpitUrl}/api/v1/search?${query}`);
        const { messages } = (await response.json()) as { messages: MailpitSummary[] };
        newest = messages[0];
        return messages.length;
      },
      { message: `an email to ${to}`, timeout: 15_000 },
    )
    .toBeGreaterThan(0);

  const response = await fetch(`${localSupabase.mailpitUrl}/api/v1/message/${newest!.ID}`);
  return (await response.json()) as MailpitMessage;
}

/**
 * Path and query of the first link of an email. Emails use the stack's `site_url` (port 3000); tests open the
 * path on their own server instead.
 */
export function firstLinkPath(html: string): string {
  const href = html.match(/href="([^"]+)"/)?.[1];
  if (!href) {
    throw new Error("The email has no link");
  }
  const url = new URL(href.replaceAll("&amp;", "&"));
  return `${url.pathname}${url.search}`;
}
