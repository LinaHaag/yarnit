import { normalizeGtin } from "@/lib/gtin";
import { newYarnInput, type Yarn, type YarnLine } from "@/lib/yarn-schema";
import { addYarn, listYarns } from "@/lib/yarn-store";
import { apiPerson } from "@/lib/supabase-auth";

/**
 * GET /api/yarns: alle bekannten Garnlinien (Marke + Name, eine pro Linie, die neueste gewinnt).
 * Für Vorschläge im Formular und zum Erkennen von Marke/Name im Banderolen-Text.
 */
export async function GET() {
  const { antwort } = await apiPerson();
  if (antwort) return antwort;
  const lines = new Map<string, { line: YarnLine; updatedAt: string }>();
  for (const y of await listYarns()) {
    const key = `${y.brand}\u0000${y.name}`.toLowerCase();
    const prev = lines.get(key);
    if (!prev || prev.updatedAt < y.updatedAt) {
      const { brand, name, weightClass, grams, meters, fiber, needleMm } = y;
      lines.set(key, { line: { brand, name, weightClass, grams, meters, fiber, needleMm }, updatedAt: y.updatedAt });
    }
  }
  const result: YarnLine[] = [...lines.values()]
    .map((entry) => entry.line)
    .sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name));
  return Response.json({ lines: result });
}

/** POST /api/yarns: speichert ein neues Garn, nachdem die Nutzerin die Angaben bestätigt hat. */
export async function POST(request: Request) {
  const { antwort } = await apiPerson();
  if (antwort) return antwort;
  const body = await request.json().catch(() => null);
  const parsed = newYarnInput.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Angaben unvollständig.", issues: parsed.error.issues }, { status: 400 });
  }
  const barcode = normalizeGtin(parsed.data.barcode);
  if (!barcode) {
    return Response.json({ error: "Ungültiger Strichcode." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const entry: Yarn = { ...parsed.data, barcode, createdAt: now, updatedAt: now, source: "label-photo" };
  const added = await addYarn(entry);
  if (!added) {
    return Response.json({ error: "Dieses Garn ist schon gespeichert." }, { status: 409 });
  }
  return Response.json({ yarn: entry }, { status: 201 });
}
