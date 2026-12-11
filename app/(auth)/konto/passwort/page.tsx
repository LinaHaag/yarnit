import type { Metadata } from "next";
import Link from "next/link";
import { AuthSeite } from "../../bausteine";
import { PasswortAendernFormular } from "../konto-teile";

export const metadata: Metadata = { title: "Passwort ändern – Yarnit" };

export default function PasswortAendernSeite() {
  return (
    <AuthSeite titel="Passwort ändern" zurueck="/konto">
      <PasswortAendernFormular />
      <Link href="/passwort-vergessen" className="py-3 text-center text-base font-semibold text-text-sekundaer">
        Passwort vergessen?
      </Link>
    </AuthSeite>
  );
}
