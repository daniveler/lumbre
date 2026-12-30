import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import { ThemeProvider } from "@/core/ui/theme-provider";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The locale comes from the signed-in user's profile (or a cookie), so `<html lang>` depends on the request
// and the app has no useful static shell: every page is rendered per request anyway (ADR 0008). Instant
// navigation is only validated where a segment opts in (`instantInsights` in next.config.ts).
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("common.appName"),
    description: t("metadata.description"),
    // Proves to Google Search Console that we own https://lumbre-coral.vercel.app, which the Google sign-in
    // consent screen needs (T-023). A public token, not a secret; harmless on the other deployments.
    verification: { google: "gE1JOHpnJ1fPap_omG6fpwrSf5q3HndmiBvFzrnGtY8" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    // suppressHydrationWarning: next-themes sets the .dark class on <html> before React hydrates.
    // data-style selects the token set; it will come from the user's profile (T-031).
    <html
      lang={locale}
      data-style="amber"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
