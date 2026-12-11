import type { Metadata } from "next";
import { AuthSeite } from "../bausteine";
import { RegistrierenFormular } from "../formulare";

export const metadata: Metadata = { title: "Konto erstellen – Yarnit" };

export default function RegistrierenSeite() {
  return (
    <AuthSeite titel="Konto erstellen" zurueck="/login" szene>
      <RegistrierenFormular />
    </AuthSeite>
  );
}
