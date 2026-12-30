import type { ReactNode } from "react";

/** Public reading pages (privacy policy): a readable column, with or without a session. */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-2xl px-6 py-12">{children}</main>;
}
