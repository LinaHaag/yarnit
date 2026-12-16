import Link from "next/link";
import { Bild, Icon, Tag } from "@/app/ui/bausteine";
import { TECHNIK_NAME, type Abschnitt, type Pattern } from "@/lib/typen";
import { HerzKnopf } from "./teile";

/** Kachel in der Bibliothek: Bild (oder Technik-Icon), Herz, Name, Technik, Objekt, «Alles da». */
export function PatternKachel({ p, bild, gemerkt, allesDa }: { p: Pattern; bild: string | null; gemerkt: boolean; allesDa: boolean }) {
  return (
    <li className="relative flex flex-col gap-1.5">
      <Link href={`/patterns/${p.id}`} className="flex flex-col gap-1.5">
        <Bild src={bild} alt="" icon={bild || p.katalog ? undefined : "nadel"} className="aspect-[4/3] w-full rounded-lg" />
        <span className="line-clamp-2 text-sm font-semibold">{p.title}</span>
        <span className="flex flex-wrap gap-1">
          {p.technique && <Tag icon="nadel">{TECHNIK_NAME[p.technique]}</Tag>}
          {p.object && <Tag>{p.object}</Tag>}
          {!p.katalog && p.sourceKind === "pdf" && <Tag icon="datei">PDF</Tag>}
          {!p.katalog && p.sourceKind === "video" && <Tag icon="video">Video</Tag>}
        </span>
        {allesDa && (
          <span>
            <Tag dunkel>Alles da</Tag>
          </span>
        )}
      </Link>
      <HerzKnopf id={p.id} gemerkt={gemerkt} klein />
    </li>
  );
}

/** Zeile in der Ordner-Ansicht. */
export function PatternZeile({ p, bild, allesDa }: { p: Pattern; bild: string | null; allesDa: boolean }) {
  return (
    <li>
      <Link href={`/patterns/${p.id}`} className="bg-white flex min-h-16 items-center gap-3 border-b border-grau-200 py-2">
        <Bild src={bild} alt="" icon={bild || p.katalog ? undefined : "nadel"} className="size-12 shrink-0 rounded-sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{p.title}</span>
          <span className="flex flex-wrap gap-1 pt-0.5">
            {p.technique && <Tag>{TECHNIK_NAME[p.technique]}</Tag>}
            {p.object && <Tag>{p.object}</Tag>}
            {allesDa && <Tag dunkel>Alles da</Tag>}
          </span>
        </span>
        <Icon name="weiter" size={18} className="text-grau-500" />
      </Link>
    </li>
  );
}

/** Anleitung als Text (Pattern-Detail). */
export function AnleitungText({ abschnitte }: { abschnitte: Abschnitt[] }) {
  return (
    <div className="flex flex-col gap-4">
      {abschnitte.map((a) => (
        <div key={a.id}>
          <h3 className="text-sm font-semibold">
            {a.title}
            {(a.repeats ?? 1) > 1 && <span className="font-normal text-text-hinweis"> ({a.repeats}×{a.repeatLabel ? ` ${a.repeatLabel}` : ""})</span>}
          </h3>
          <p className="text-sm leading-6 whitespace-pre-line">{a.text}</p>
        </div>
      ))}
    </div>
  );
}

