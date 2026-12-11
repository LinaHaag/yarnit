import { normalizeGtin } from "@/lib/gtin";
import { getYarn } from "@/lib/yarn-store";

/** GET /api/yarns/:barcode → das Garn, oder 404 wenn noch unbekannt. */
export async function GET(_req: Request, ctx: RouteContext<"/api/yarns/[barcode]">) {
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
