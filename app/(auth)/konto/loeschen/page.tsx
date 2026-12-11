import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/app/scan/ui";
import { aktuellePerson, hatPasswort } from "@/lib/supabase-auth";
import { AuthSeite } from "../../bausteine";
import { KontoLoeschenFormular } from "../konto-teile";

export const metadata: Metadata = { title: "Konto löschen – Yarnit" };

export default async function KontoLoeschenSeite() {
  const person = await aktuellePerson();
  if (!person) redirect("/login");
  return (
    <AuthSeite titel="Konto löschen" zurueck="/konto">
      <p className="flex items-center gap-2.5 rounded-s bg-status-fehler-weich px-3 py-3 text-sm font-semibold text-status-fehler">
        <Icon name="warn" size={20} /> Das kann nicht rückgängig gemacht werden.
      </p>
      <div className="text-base text-text-primaer">
        <p>Wenn du dein Konto löschst, entfernen wir:</p>
        <ul className="mt-2 list-disc pl-5 text-sm leading-6 text-text-sekundaer">
          <li>Dein Garn und deine Materialien</li>
          <li>Projekte, Reihenzähler und Notizen</li>
          <li>Gespeicherte Patterns und Wishlist</li>
          <li>Masse und Maschenproben</li>
        </ul>
      </div>
      <KontoLoeschenFormular mitPasswort={hatPasswort(person)} />
      <Link href="/konto" className="py-3 text-center text-base font-semibold text-text-sekundaer">
        Abbrechen
      </Link>
    </AuthSeite>
  );
}
