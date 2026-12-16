import type { Metadata } from "next";
import Link from "next/link";
import { AuthSeite } from "../../bausteine";
import { PasswortAendernFormular } from "../konto-teile";

export const metadata: Metadata = { title: "Passwort ändern – Yarnit" };

export default function PasswortAendernSeite() {
  return (
    <AuthSeite titel="Passwort ändern" zurueck="/konto">
      <PasswortAendernFormular />
      <Link href="/passwort-vergessen" className="py-3 text-center text-sm font-medium underline underline-offset-4">
        Passwort vergessen?
      </Link>
    </AuthSeite>
  );
}
