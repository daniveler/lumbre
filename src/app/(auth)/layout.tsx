import type { ReactNode } from "react";

/** Pages reached without a session (sign-in, password reset, email links): one centred card. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center p-6">{children}</main>
  );
}
