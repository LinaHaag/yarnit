import { normalizeGtin } from "@/lib/gtin";
import { newYarnInput } from "@/lib/yarn-schema";
import { getYarn, updateYarn } from "@/lib/yarn-store";
import { apiPerson } from "@/lib/supabase-auth";

/** GET /api/yarns/:barcode → das Garn, oder 404 wenn noch unbekannt. */
export async function GET(_req: Request, ctx: RouteContext<"/api/yarns/[barcode]">) {
  const { antwort } = await apiPerson();
  if (antwort) return antwort;
  const { barcode } = await ctx.params;
  const code = normalizeGtin(barcode);
  if (!code) {
    return Response.json({ error: "Ungültiger Strichcode." }, { status: 400 });
  }
  const found = await getYarn(code);
  if (!found) {
    return Response.json({ barcode: code, yarn: null }, { status: 404 });
  }
  return Response.json({ barcode: code, yarn: found });
}

/**
 * PUT /api/yarns/:barcode: korrigiert die Angaben eines gespeicherten Garns.
 * Nur angemeldet. Jede angemeldete Person kann korrigieren; der Verlauf steht in yarn_changes.
 */
export async function PUT(request: Request, ctx: RouteContext<"/api/yarns/[barcode]">) {
  const { antwort } = await apiPerson();
  if (antwort) return antwort;
  const { barcode } = await ctx.params;
  const code = normalizeGtin(barcode);
  if (!code) {
    return Response.json({ error: "Ungültiger Strichcode." }, { status: 400 });
  }
  const parsed = newYarnInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Angaben unvollständig.", issues: parsed.error.issues }, { status: 400 });
  }
  if (normalizeGtin(parsed.data.barcode) !== code) {
    return Response.json({ error: "Der Strichcode lässt sich nicht ändern." }, { status: 400 });
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Strichcode kommt aus der URL
  const { barcode: _ignored, ...fields } = parsed.data;
  const updated = await updateYarn(code, fields);
  if (!updated) {
    return Response.json({ error: "Dieses Garn gibt es nicht." }, { status: 404 });
  }
  return Response.json({ yarn: updated });
}
