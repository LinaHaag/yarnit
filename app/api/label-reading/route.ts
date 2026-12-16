import Anthropic from "@anthropic-ai/sdk";
import { connection } from "next/server";
import { claudeConfigured, LabelUnreadableError, readLabel, type ImageMediaType } from "@/lib/read-label";
import { apiPerson } from "@/lib/supabase-auth";

const MEDIA_TYPES: ImageMediaType[] = ["image/jpeg", "image/png", "image/webp", "image/gif"];
// Claude nimmt Bilder bis 5 MB. Der Client verkleinert Fotos vorher.
const MAX_BYTES = 5 * 1024 * 1024;

/** GET: ist Claude auf dem Server eingerichtet? Sonst liest der Browser selbst (Tesseract). */
export async function GET() {
  const { antwort } = await apiPerson();
  if (antwort) return antwort;
  await connection(); // zur Laufzeit prüfen, nicht beim Build
  return Response.json({ claude: claudeConfigured() });
}

/** POST multipart/form-data mit Feld "image": liest die Banderole mit Claude aus. */
export async function POST(request: Request) {
  const { antwort } = await apiPerson();
  if (antwort) return antwort;
  if (!claudeConfigured()) {
    return Response.json({ error: "Auslesen mit Claude ist nicht eingerichtet." }, { status: 503 });
  }
  const form = await request.formData().catch(() => null);
  const image = form?.get("image");
  if (!(image instanceof File)) {
    return Response.json({ error: "Kein Foto mitgeschickt." }, { status: 400 });
  }
  if (!MEDIA_TYPES.includes(image.type as ImageMediaType)) {
    return Response.json({ error: "Nur JPEG, PNG, WebP oder GIF." }, { status: 415 });
  }
  if (image.size > MAX_BYTES) {
    return Response.json({ error: "Foto ist grösser als 5 MB." }, { status: 413 });
  }

  const base64 = Buffer.from(await image.arrayBuffer()).toString("base64");
  try {
    const reading = await readLabel(base64, image.type as ImageMediaType);
    return Response.json({ reading });
  } catch (err) {
    if (err instanceof LabelUnreadableError) {
      return Response.json({ error: err.message }, { status: 422 });
    }
    if (err instanceof Anthropic.AuthenticationError) {
      console.error("Claude API: Zugangsdaten fehlen oder sind ungültig.");
      return Response.json({ error: "Auslesen ist auf dem Server nicht eingerichtet." }, { status: 503 });
    }
    if (err instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "Gerade zu viele Anfragen. Bitte gleich nochmal versuchen." }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      console.error(`Claude API error ${err.status}:`, err.message);
      return Response.json({ error: "Auslesen fehlgeschlagen." }, { status: 502 });
    }
    throw err;
  }
}
