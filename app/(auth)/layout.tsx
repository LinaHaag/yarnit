import type { ReactNode } from "react";

/**
 * Login- und Konto-Seiten lesen die Sitzung aus den Cookies und leiten je nach Anmeldung weiter.
 * Sie werden deshalb bei jedem Aufruf neu gerendert (kein statischer Rahmen, Cache Components).
 */
export const instant = false;

export default function AuthLayout({ children }: { children: ReactNode }) {
  return children;
}
