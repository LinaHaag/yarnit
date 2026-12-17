import { randomUUID } from "node:crypto";
import { apiPerson, authClient } from "@/lib/supabase-auth";
import { BUCKET } from "@/lib/daten";
import { holen, pdfText, pdfTitelbild } from "@/lib/pattern-import";
import { entwurfAusText, meta, seitenBild, seitenText, seitenTitel, youtubeAus, youtubeId, type Entwurf } from "@/lib/pattern-text";

/**
 * POST { pdfPfad } oder { link }: liest ein hochgeladenes PDF oder einen Link und gibt einen Entwurf fürs Pattern zurück.
 * Ohne KI: Text als Anleitung, YouTube-Beschreibung als Anleitung. Gespeichert wird erst im Schritt «Ergebnis».
 */
export async function POST(request: Request) {
  const { person, antwort } = await apiPerson();
  if (antwort) return antwort;
  const body = (await request.json().catch(() => null)) as { pdfPfad?: unknown; link?: unknown; name?: unknown; text?: unknown } | null;

  try {
    // Eingefügter Text (z. B. kopierte Video-Beschreibung): gleich auslesen wie ein PDF, Quelle «manuell» (Usability-Test P3-05).
    if (typeof body?.text === "string") {
      const text = body.text.slice(0, 60_000);
      const erste = text.split("\n").map((z) => z.trim()).find((z) => z.length >= 3 && z.length <= 80 && !/^(?:material|garn|yarn|runde|rd\b|reihe|row)/i.test(z));
      return Response.json({ entwurf: entwurfAusText(text, { title: erste ?? "Eingefügtes Pattern", sourceKind: "manuell" }) });
    }
    if (typeof body?.pdfPfad === "string") {
      const pfad = body.pdfPfad;
      if (!pfad.startsWith(`${person.id}/`) || pfad.includes("..") || !pfad.endsWith(".pdf")) return Response.json({ error: "Ungültige Datei." }, { status: 400 });
      const db = await authClient();
      const { data, error } = await db.storage.from(BUCKET).download(pfad);
      if (error || !data) return Response.json({ error: "Das PDF ist nicht mehr da. Bitte nochmals hochladen." }, { status: 404 });
      const name = typeof body.name === "string" ? body.name.slice(0, 200) : "Pattern.pdf";
      const bytes = await data.arrayBuffer();
      // Kopie, weil PDF.js den Speicher beim Lesen übernimmt (danach wäre er fürs Titelbild leer).
      const { text, seiten } = await pdfText(bytes.slice(0));
      const entwurf = entwurfAusText(text, {
        title: name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim(),
        sourceKind: "pdf",
        sourceFile: pfad,
        sourceName: name,
        sourceMeta: { seiten, bytes: data.size },
      });
      if (entwurf.nichtLesbar) entwurf.nichtLesbar = "In diesem PDF finden wir keinen Text (wohl eingescannte Seiten). Du kannst die Angaben von Hand erfassen; das PDF bleibt als Original gespeichert.";
      // Titelbild aus dem PDF gleich als Pattern-Bild ablegen; klappt das nicht, geht es ohne Bild weiter.
      let bildUrl: string | null = null;
      const bild = await pdfTitelbild(bytes).catch((err) => {
        console.error("Titelbild aus PDF:", err);
        return null;
      });
      if (bild) {
        const bildPfad = `${person.id}/pattern/${randomUUID()}.${bild.typ === "image/jpeg" ? "jpg" : "png"}`;
        const hoch = await db.storage.from(BUCKET).upload(bildPfad, bild.bytes, { contentType: bild.typ, upsert: false });
        if (!hoch.error) {
          entwurf.imagePath = bildPfad;
          bildUrl = (await db.storage.from(BUCKET).createSignedUrl(bildPfad, 60 * 60)).data?.signedUrl ?? null;
        }
      }
      return Response.json({ entwurf, bildUrl });
    }

    if (typeof body?.link === "string") {
      let url: URL;
      try {
        url = new URL(body.link.trim());
      } catch {
        return Response.json({ error: "Das ist kein gültiger Link." }, { status: 400 });
      }
      const yt = youtubeId(url);
      if (yt) {
        const watch = `https://www.youtube.com/watch?v=${encodeURIComponent(yt)}`;
        const { html } = await holen(watch);
        const v = youtubeAus(html);
        const entwurf: Entwurf = v.beschreibung
          ? entwurfAusText(v.beschreibung, { title: v.titel ?? "Video-Pattern", sourceKind: "video", sourceUrl: watch, sourceName: v.kanal ?? "YouTube", sourceMeta: v.dauer ? { dauer: v.dauer } : {} })
          : { title: v.titel ?? "Video-Pattern", sourceKind: "video", sourceUrl: watch, sourceName: "YouTube", nichtLesbar: "Das Video hat keine Beschreibung. Du kannst die Anleitung von Hand erfassen; der Link bleibt gespeichert." };
        return Response.json({ entwurf });
      }
      const seite = await holen(url.toString());
      if (seite.daten) {
        const { text, seiten } = await pdfText(seite.daten);
        return Response.json({ entwurf: entwurfAusText(text, { title: decodeURIComponent(seite.url.pathname.split("/").pop() ?? "Pattern").replace(/\.pdf$/i, ""), sourceKind: "link", sourceUrl: seite.url.toString(), sourceName: seite.url.hostname, sourceMeta: { seiten } }) });
      }
      const titel = seitenTitel(seite.html, seite.url.hostname) ?? seite.url.hostname;
      const entwurf = entwurfAusText(seitenText(seite.html), {
        title: titel,
        description: meta(seite.html, "og:description") ?? meta(seite.html, "description"),
        sourceKind: "link",
        sourceUrl: seite.url.toString(),
        sourceName: seite.url.hostname.replace(/^www\./, ""),
      });
      if (entwurf.nichtLesbar) entwurf.nichtLesbar = "Der Link führt zu keiner lesbaren Anleitung (z. B. nur Bilder oder Login nötig). Lade das PDF hoch oder fotografiere die Seiten.";
      // Vorschaubild der Seite: nur verlinkt (wie beim Teilen eines Links), nicht in unseren Speicher kopiert.
      const bild = seitenBild(seite.html, seite.url);
      if (bild) entwurf.imagePath = bild;
      return Response.json({ entwurf, bildUrl: bild });
    }
  } catch (err) {
    const text = err instanceof Error && /Link|Seite|Weiterleitung|gross/.test(err.message) ? err.message : "Lesen hat nicht geklappt.";
    return Response.json({ error: text }, { status: 422 });
  }
  return Response.json({ error: "PDF oder Link fehlt." }, { status: 400 });
}
