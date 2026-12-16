import { randomUUID } from "node:crypto";
import { authClient, apiPerson } from "@/lib/supabase-auth";
import { BUCKET } from "@/lib/daten";

/** Erlaubte Dateien: Fotos (schon im Browser verkleinert) und PDFs. */
const TYPEN: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};
const MAX_BYTES = 20 * 1024 * 1024;
const ZWECKE = ["garn", "zubehoer", "pattern", "projekt", "notiz"] as const;

/**
 * POST multipart/form-data mit «datei» und «zweck»: legt die Datei im privaten Bucket ab (Ordner der Person)
 * und gibt den Pfad zurück. Speichern am Garn, Pattern usw. macht danach die jeweilige Aktion.
 */
export async function POST(request: Request) {
  const { person, antwort } = await apiPerson();
  if (antwort) return antwort;
  const form = await request.formData().catch(() => null);
  const datei = form?.get("datei");
  const zweck = String(form?.get("zweck") ?? "");
  if (!(datei instanceof File)) return Response.json({ error: "Keine Datei mitgeschickt." }, { status: 400 });
  if (!ZWECKE.includes(zweck as (typeof ZWECKE)[number])) return Response.json({ error: "Unbekannter Zweck." }, { status: 400 });
  const ext = TYPEN[datei.type];
  if (!ext) return Response.json({ error: "Nur Fotos (JPEG, PNG, WebP) oder PDF." }, { status: 415 });
  if (datei.size > MAX_BYTES) return Response.json({ error: "Die Datei ist grösser als 20 MB." }, { status: 413 });

  const pfad = `${person.id}/${zweck}/${randomUUID()}.${ext}`;
  const db = await authClient();
  const { error } = await db.storage.from(BUCKET).upload(pfad, datei, { contentType: datei.type, upsert: false });
  if (error) return Response.json({ error: "Hochladen hat nicht geklappt. Versuch es nochmal." }, { status: 502 });
  const { data } = await db.storage.from(BUCKET).createSignedUrl(pfad, 60 * 60);
  return Response.json({ pfad, url: data?.signedUrl ?? null, name: datei.name, bytes: datei.size }, { status: 201 });
}
