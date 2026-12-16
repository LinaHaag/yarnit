import { apiPerson, authClient } from "@/lib/supabase-auth";
import { BUCKET } from "@/lib/daten";
import { holen, pdfText } from "@/lib/pattern-import";
import { entwurfAusText, meta, seitenText, youtubeAus, youtubeId, type Entwurf } from "@/lib/pattern-text";

/**
 * POST { pdfPfad } oder { link }: liest ein hochgeladenes PDF oder einen Link und gibt einen Entwurf fürs Pattern zurück.
 * Ohne KI: Text als Anleitung, YouTube-Beschreibung als Anleitung. Gespeichert wird erst im Schritt «Ergebnis».
 */
export async function POST(request: Request) {
  const { person, antwort } = await apiPerson();
  if (antwort) return antwort;
  const body = (await request.json().catch(() => null)) as { pdfPfad?: unknown; link?: unknown; name?: unknown } | null;

  try {
    if (typeof body?.pdfPfad === "string") {
      const pfad = body.pdfPfad;
      if (!pfad.startsWith(`${person.id}/`) || pfad.includes("..") || !pfad.endsWith(".pdf")) return Response.json({ error: "Ungültige Datei." }, { status: 400 });
      const db = await authClient();
      const { data, error } = await db.storage.from(BUCKET).download(pfad);
      if (error || !data) return Response.json({ error: "Das PDF ist nicht mehr da. Bitte nochmals hochladen." }, { status: 404 });
      const name = typeof body.name === "string" ? body.name.slice(0, 200) : "Pattern.pdf";
      const { text, seiten } = await pdfText(await data.arrayBuffer());
      const entwurf = entwurfAusText(text, {
        title: name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim(),
        sourceKind: "pdf",
        sourceFile: pfad,
        sourceName: name,
        sourceMeta: { seiten, bytes: data.size },
      });
      if (entwurf.nichtLesbar) entwurf.nichtLesbar = "In diesem PDF finden wir keinen Text (wohl eingescannte Seiten). Du kannst die Angaben von Hand erfassen; das PDF bleibt als Original gespeichert.";
      return Response.json({ entwurf });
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
      const titel = meta(seite.html, "og:title") ?? seite.html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? seite.url.hostname;
      const entwurf = entwurfAusText(seitenText(seite.html), {
        title: titel,
        description: meta(seite.html, "og:description") ?? meta(seite.html, "description"),
        sourceKind: "link",
        sourceUrl: seite.url.toString(),
        sourceName: seite.url.hostname.replace(/^www\./, ""),
      });
      if (entwurf.nichtLesbar) entwurf.nichtLesbar = "Der Link führt zu keiner lesbaren Anleitung (z. B. nur Bilder oder Login nötig). Lade das PDF hoch oder fotografiere die Seiten.";
      return Response.json({ entwurf });
    }
  } catch (err) {
    const text = err instanceof Error && /Link|Seite|Weiterleitung|gross/.test(err.message) ? err.message : "Lesen hat nicht geklappt.";
    return Response.json({ error: text }, { status: 422 });
  }
  return Response.json({ error: "PDF oder Link fehlt." }, { status: 400 });
}
