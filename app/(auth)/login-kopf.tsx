import { Icon } from "@/app/ui/bausteine";

/** Kopf der Anmeldeseite wie im Hi-Fi: pinker Kreis mit Garn-Icon, «Yarnit» gross, Begrüssung. */
export function LoginKopf({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 pt-8 pb-2 text-center">
      <span className="flex size-[72px] items-center justify-center rounded-full bg-pink-300 text-ink" aria-hidden>
        <Icon name="garn" size={28} />
      </span>
      <h1 className="font-display text-[60px] leading-[64px] font-bold tracking-[-0.03em]">Yarnit</h1>
      <p className="max-w-72 text-sm leading-5 text-sand-800">{text}</p>
    </div>
  );
}
