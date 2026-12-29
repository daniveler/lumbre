import type { ReactNode } from "react";

export type NavItem = {
  href: string;
  /** Already translated. */
  label: string;
  icon: ReactNode;
};

/** `/` matches only the home page; any other item also matches its sub-pages (`/apps/reading/…`). */
export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
