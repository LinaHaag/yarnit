import { Knaeuel } from "@/app/scan/ui";

/**
 * Woll-Szene für Anmelden und Registrieren: Pastell-Fläche mit Wollknäueln im Sticker-Stil (Umrandung, Stränge, Nadeln)
 * in den Markenfarben und einem gehäkelten Rand (Picots) als Übergang zum weissen Formular. Rein dekorativ.
 * Pastell nur hier, weil es Wolle zeigt (Regel aus «Hell & Klar»); Formulare und Knöpfe bleiben unverändert.
 * `kompakt`: niedrige Fassung, über der die Kopfzeile (Zurück, Titel) liegt.
 */
export function WollSzene({ kompakt = false }: { kompakt?: boolean }) {
  const h = kompakt ? 120 : 184;
  return (
    <div className="relative overflow-hidden bg-tuerkis-weich" style={{ height: h }} aria-hidden>
      <svg className="absolute inset-0 size-full" viewBox={`0 0 390 ${h}`} preserveAspectRatio="xMidYMid slice">
        <circle cx="352" cy={kompakt ? 0 : 22} r="96" fill="#ffe9ef" />
        <circle cx="26" cy={h - 14} r="84" fill="#fef6d8" />
        <circle cx="262" cy={h + 12} r="56" fill="#f7ebf8" />
      </svg>
      {kompakt ? (
        <>
          <Knaeuel nadeln size={64} farbe="#7dd3dc" className="knaeuel-schweben absolute top-[48px] left-[calc(50%-40px)]" />
          <Knaeuel size={40} farbe="#f09fb6" className="knaeuel-schweben absolute top-[62px] right-[14%] [animation-delay:-2s]" />
          <Knaeuel size={32} farbe="#f9d762" className="knaeuel-schweben absolute top-[64px] left-[12%] [animation-delay:-4s]" />
          <Knaeuel size={26} farbe="#e6b5f2" className="knaeuel-schweben absolute top-[60px] left-[30%] [animation-delay:-1s]" />
        </>
      ) : (
        <>
          <Knaeuel nadeln size={118} farbe="#7dd3dc" className="knaeuel-schweben absolute top-[30px] left-[calc(50%-74px)]" />
          <Knaeuel size={58} farbe="#f09fb6" className="knaeuel-schweben absolute top-[96px] right-[12%] [animation-delay:-2s]" />
          <Knaeuel size={44} farbe="#f9d762" className="knaeuel-schweben absolute top-[22px] left-[10%] [animation-delay:-4s]" />
          <Knaeuel size={34} farbe="#e6b5f2" className="knaeuel-schweben absolute top-[26px] right-[18%] [animation-delay:-1s]" />
        </>
      )}
      <div className="absolute inset-x-0 bottom-0 h-3 bg-[radial-gradient(circle_at_12px_12px,#fff_11.5px,transparent_12px)] bg-size-[24px_12px] bg-repeat-x" />
    </div>
  );
}

/** Kopf der Anmeldeseite: grosse Woll-Szene, darunter Name und Begrüssung. */
export function LoginKopf({ text }: { text: string }) {
  return (
    <div className="-mx-4 -mt-2 flex flex-col">
      <WollSzene />
      <div className="flex flex-col items-center gap-2 px-4 pt-3 pb-2 text-center">
        <h1 className="text-[28px] leading-9 font-semibold text-text-primaer">Yarnit</h1>
        <p className="text-base leading-6 text-text-sekundaer">{text}</p>
      </div>
    </div>
  );
}
