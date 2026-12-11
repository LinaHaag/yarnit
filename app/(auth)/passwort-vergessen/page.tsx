import type { Metadata } from "next";
import { AuthSeite } from "../bausteine";
import { PasswortVergessenFormular } from "../formulare";

export const metadata: Metadata = { title: "Passwort vergessen – Yarnit" };

export default function PasswortVergessenSeite() {
  return (
    <AuthSeite titel="Passwort vergessen" zurueck="/login">
      <PasswortVergessenFormular />
    </AuthSeite>
  );
}
