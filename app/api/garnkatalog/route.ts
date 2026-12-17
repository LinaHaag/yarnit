import { passendZu, suchen } from "@/lib/garnkatalog";
import { apiPerson } from "@/lib/supabase-auth";

/**
 * GET /api/garnkatalog?q=lang merino 18           → Freitext-Suche
 * GET /api/garnkatalog?brand=…&name=…&colorCode=… → passend zur gelesenen Banderole
 * Liefert Garne aus Schweizer Shops ohne Strichcode (siehe lib/garnkatalog.ts). Nur angemeldet.
 */
export async function GET(request: Request) {
  const { antwort } = await apiPerson();
  if (antwort) return antwort;
  const p = new URL(request.url).searchParams;
  const q = p.get("q");
  const garne = q != null ? suchen(q) : passendZu({ brand: p.get("brand"), name: p.get("name"), colorCode: p.get("colorCode") });
  return Response.json({ garne });
}
