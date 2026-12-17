import Link from "next/link";
import { Bild, Icon, Tag } from "@/app/ui/bausteine";
import { TECHNIK_NAME, type Abschnitt, type Pattern } from "@/lib/typen";
import { HerzKnopf } from "./teile";

/** Kachel in der Bibliothek: Bild (oder Technik-Icon), Herz, Name, Technik, Objekt, «Alles da». */
export function PatternKachel({ p, bild, gemerkt, allesDa }: { p: Pattern; bild: string | null; gemerkt: boolean; allesDa: boolean }) {
  return (
    <li className="relative">
      <Link href={`/patterns/${p.id}`} className="flex h-full flex-col gap-2 rounded-lg bg-white p-2 pb-3 hover:bg-sand-100">
        <Bild src={bild} alt="" icon={bild ? undefined : "patterns"} className="aspect-[4/3] w-full rounded-md" />
        <span className="line-clamp-2 px-1 pt-1 text-sm font-semibold">{p.title}</span>
        <span className="flex flex-wrap gap-1.5 px-1">
          {p.technique && <Tag>{TECHNIK_NAME[p.technique]}</Tag>}
          {p.object && <Tag>{p.object}</Tag>}
          {!p.katalog && p.sourceKind === "pdf" && <Tag icon="datei">PDF</Tag>}
          {!p.katalog && p.sourceKind === "video" && <Tag icon="video">Video</Tag>}
        </span>
        {allesDa && (
          <span className="px-1">
            <Tag dunkel>Alles da</Tag>
          </span>
        )}
      </Link>
      <HerzKnopf id={p.id} titel={p.title} gemerkt={gemerkt} klein />
    </li>
  );
}

/** Zeile in der Ordner-Ansicht. */
export function PatternZeile({ p, bild, allesDa }: { p: Pattern; bild: string | null; allesDa: boolean }) {
  return (
    <li>
      <Link href={`/patterns/${p.id}`} className="flex min-h-16 items-center gap-3 rounded-lg bg-white p-2 pr-4 hover:bg-sand-100">
        <Bild src={bild} alt="" icon={bild ? undefined : "patterns"} className="size-16 shrink-0 rounded-md" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{p.title}</span>
          <span className="flex flex-wrap gap-1.5 pt-1">
            {p.technique && <Tag>{TECHNIK_NAME[p.technique]}</Tag>}
            {p.object && <Tag>{p.object}</Tag>}
            {allesDa && <Tag dunkel>Alles da</Tag>}
          </span>
        </span>
        <Icon name="weiter" size={20} />
      </Link>
    </li>
  );
}

/** Anleitung als Text (Pattern-Detail). */
export function AnleitungText({ abschnitte }: { abschnitte: Abschnitt[] }) {
  return (
    <div className="flex flex-col gap-3">
      {abschnitte.map((a) => (
        <div key={a.id} className="flex flex-col gap-3 rounded-lg bg-white p-4">
          <h3 className="text-[15px] font-semibold">
            {a.title}
            {(a.repeats ?? 1) > 1 && <span> ({a.repeats}×{a.repeatLabel ? `, ${a.repeatLabel}` : ""})</span>}
          </h3>
          <p className="text-sm leading-5 whitespace-pre-line">{a.text}</p>
        </div>
      ))}
    </div>
  );
}

