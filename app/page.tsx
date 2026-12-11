import Link from "next/link";
import { buttonClass, Knaeuel } from "@/app/scan/ui";
import { aktuellePerson } from "@/lib/supabase-auth";

/** Liest die Sitzung aus den Cookies, wird bei jedem Aufruf neu gerendert. */
export const instant = false;

/** Vorläufige Startseite, bis «01 Home» gebaut ist. */
export default async function Home() {
  const person = await aktuellePerson();
  const name = String(person?.user_metadata?.name ?? person?.user_metadata?.full_name ?? "").trim();
  return (
    <div className="flex flex-1 justify-center bg-hintergrund-gedaempft">
      <main className="flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-4 bg-hintergrund-seite px-4 text-center">
        <Knaeuel size={80} farbe="#7dd3dc" />
        <h1 className="text-[28px] font-semibold text-text-primaer">{person ? `Hallo${name ? ` ${name}` : ""}!` : "Yarnit"}</h1>
        <p className="text-base text-text-sekundaer">{person ? `Angemeldet als ${person.email}` : "Dein Garn, deine Projekte – an einem Ort."}</p>
        <div className="flex w-full flex-col gap-3 pt-4">
          <Link href="/scan" className={buttonClass("primaer", "w-full")}>Wolle scannen</Link>
          <Link href={person ? "/konto" : "/login"} className={buttonClass("sekundaer", "w-full")}>{person ? "Konto" : "Anmelden"}</Link>
        </div>
      </main>
    </div>
  );
}
