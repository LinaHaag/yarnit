import { Icon } from "@/app/ui/bausteine";

/** Kopf der Anmeldeseite wie im Lo-Fi: grauer Kreis mit Garn-Icon, Name, Begrüssung. */
export function LoginKopf({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 pt-10 pb-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-grau-100" aria-hidden>
        <Icon name="garn" size={30} />
      </span>
      <h1 className="text-[28px] leading-9 font-bold">Yarnit</h1>
      <p className="max-w-72 text-base leading-6 text-text-sekundaer">{text}</p>
    </div>
  );
}
