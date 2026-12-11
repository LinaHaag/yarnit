import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { labelReading, type LabelReading } from "./yarn-schema";

/**
 * Claude ist optional. Ohne Schlüssel liest die App die Banderole im Browser mit Tesseract
 * (lib/ocr-label.ts). Der Schlüssel kommt aus der Umgebung (.env.local) und nie in den Browser.
 */
export function claudeConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

let client: Anthropic | null = null;

const SYSTEM = `Du liest Banderolen (Etiketten) von Strick- und Häkelgarn auf Fotos.
Gib nur zurück, was wirklich auf der Banderole steht oder eindeutig daraus folgt. Rate nicht:
ist ein Feld nicht lesbar oder nicht vorhanden, setze null (bei fiber eine leere Liste).
- Lauflänge in Metern. Steht nur eine Angabe in Yards, rechne um (1 yd = 0.9144 m) und runde auf ganze Meter.
- Gewicht in Gramm. Steht nur eine Angabe in Unzen, rechne um (1 oz = 28.35 g) und runde.
- Nadelstärke in mm. US-Nadelgrössen nur umrechnen, wenn keine mm-Angabe da ist.
- weightClass nur setzen, wenn die Banderole eine Stärkeklasse (Symbol 0–7 oder Bezeichnung wie DK, Aran, Fingering) zeigt.
- Pflegesymbole, Maschenprobe und Werbetexte ignorieren.`;

export type ImageMediaType = "image/jpeg" | "image/png" | "image/webp" | "image/gif";

export class LabelUnreadableError extends Error {}

export async function readLabel(imageBase64: string, mediaType: ImageMediaType): Promise<LabelReading> {
  client ??= new Anthropic();
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    // Bei einer Ablehnung durch die Sicherheitsfilter übernimmt automatisch ein anderes Modell.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(labelReading) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } },
          { type: "text", text: "Lies diese Garn-Banderole aus." },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new LabelUnreadableError("Die Banderole konnte nicht ausgelesen werden.");
  }
  return response.parsed_output;
}
