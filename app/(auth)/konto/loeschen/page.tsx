import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/app/ui/bausteine";
import { aktuellePerson, hatPasswort } from "@/lib/supabase-auth";
import { AuthSeite } from "../../bausteine";
import { KontoLoeschenFormular } from "../konto-teile";

export const metadata: Metadata = { title: "Konto löschen – Yarnit" };

export default async function KontoLoeschenSeite() {
  const person = await aktuellePerson();
  if (!person) redirect("/login");
  return (
    <AuthSeite titel="Konto löschen" zurueck="/konto">
      <p className="flex items-center gap-2.5 rounded-md bg-ziegel-100 px-4 py-3 text-sm font-semibold text-ziegel-700">
        <Icon name="warn" size={20} /> Das kann nicht rückgängig gemacht werden.
      </p>
      <div className="text-base text-text-primaer">
        <p>Wenn du dein Konto löschst, entfernen wir:</p>
        <ul className="mt-2 list-disc pl-5 text-sm leading-6 text-text-sekundaer">
          <li>Dein Garn, dein Zubehör und deine Sammlungen</li>
          <li>Projekte, Rundenzähler, Notizen und Fotos</li>
          <li>Hochgeladene und gemerkte Patterns, Ordner</li>
          <li>Deine Grössentabelle</li>
        </ul>
      </div>
      <KontoLoeschenFormular mitPasswort={hatPasswort(person)} />
      <Link href="/konto" className="py-3 text-center text-base font-semibold">
        Abbrechen
      </Link>
    </AuthSeite>
  );
}
