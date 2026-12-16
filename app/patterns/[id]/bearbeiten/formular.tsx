"use client";

import { useRouter } from "next/navigation";
import { patternSpeichern } from "@/app/aktionen/patterns";
import type { Pattern } from "@/lib/typen";
import { PatternEditor } from "../../editor";

export default function PatternBearbeiten({ pattern, bildUrl }: { pattern: Pattern; bildUrl: string | null }) {
  const router = useRouter();
  const { id, katalog, createdAt, ...eingabe } = pattern;
  void katalog;
  void createdAt;
  return (
    <PatternEditor
      titel="Pattern bearbeiten"
      allesOffen
      start={{ ...eingabe, sourceKind: eingabe.sourceKind === "katalog" ? "manuell" : eingabe.sourceKind }}
      bildUrl={bildUrl}
      onZurueck={() => router.push(`/patterns/${id}`)}
      onSpeichern={async (p) => {
        const r = await patternSpeichern(id, p);
        if (!r.ok) return r.fehler;
        router.push(`/patterns/${id}`);
        router.refresh();
        return null;
      }}
    />
  );
}
