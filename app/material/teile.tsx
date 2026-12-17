"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Button, Feld, Icon, IconKnopf, eingabeClass } from "@/app/ui/bausteine";
import { Sheet, Stepper } from "@/app/ui/interaktiv";
import {
  favoritSetzen,
  garnFotoSetzen,
  garnLoeschen,
  knaeuelSetzen,
  sammlungAnlegen,
  sammlungenFuerGarn,
  sammlungLoeschen,
  sammlungUmbenennen,
  type Ergebnis,
} from "@/app/aktionen/material";
import { hochladen } from "@/lib/hochladen";

/** Führt eine Server-Aktion aus und zeigt einen Fehler, falls sie nicht klappt. */
export function useAktion() {
  const [laeuft, start] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  const ausfuehren = (f: () => Promise<Ergebnis<unknown>>, danach?: () => void) =>
    start(async () => {
      setFehler(null);
      const r = await f();
      if (!r.ok) setFehler(r.fehler);
      else danach?.();
    });
  return { laeuft, fehler, ausfuehren, setFehler };
}

export function FehlerText({ fehler }: { fehler: string | null }) {
  if (!fehler) return null;
  return (
    <p role="alert" className="flex items-start gap-3 rounded-lg bg-ziegel-100 px-4 py-3 text-[13px] font-medium text-ziegel-600">
      <Icon name="warn" size={20} /> {fehler}
    </p>
  );
}

export function FavoritKnopf({ id, favorit }: { id: string; favorit: boolean }) {
  const [an, setAn] = useState(favorit);
  const { ausfuehren } = useAktion();
  return (
    <IconKnopf
      icon="herz"
      label={an ? "Aus Favoriten entfernen" : "Zu Favoriten"}
      aktiv={an}
      onClick={() => {
        setAn(!an);
        ausfuehren(() => favoritSetzen(id, !an));
      }}
    />
  );
}

export function KnaeuelZaehler({ id, knaeuel }: { id: string; knaeuel: number }) {
  const [n, setN] = useState(knaeuel);
  const { fehler, ausfuehren } = useAktion();
  return (
    <>
      <Stepper
        label="Knäuel"
        wert={n}
        min={0}
        schritt={0.5}
        gross
        onChange={(neu) => {
          setN(neu);
          ausfuehren(() => knaeuelSetzen(id, neu));
        }}
      />
      <FehlerText fehler={fehler} />
    </>
  );
}

/** Rundes Foto mit «Foto ändern» (Kamera oder Galerie). */
export function GarnFoto({ id, url, farbe }: { id: string; url: string | null; farbe: string | null }) {
  const [bild, setBild] = useState(url);
  const [laedt, setLaedt] = useState(false);
  const { fehler, ausfuehren, setFehler } = useAktion();
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="flex h-44 w-full items-center justify-center overflow-hidden rounded-lg bg-white">
        {bild ? (
          // eslint-disable-next-line @next/next/no-img-element -- signierter Link aus Supabase
          <img src={bild} alt="Foto des Garns" className="size-full object-cover" />
        ) : farbe ? (
          <span aria-hidden className="size-32 rounded-full border border-black/10" style={{ background: farbe }} />
        ) : (
          <Icon name="bild" size={36} className="text-sand-700" />
        )}
      </span>
      <label className="flex min-h-11 cursor-pointer items-center text-sm font-medium has-[:focus-visible]:outline-2">
        {laedt ? "Lädt …" : bild ? "Foto ändern" : "Foto hinzufügen"}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setLaedt(true);
            try {
              const h = await hochladen(f, "garn");
              setBild(h.url);
              ausfuehren(() => garnFotoSetzen(id, h.pfad));
            } catch (err) {
              setFehler((err as Error).message);
            } finally {
              setLaedt(false);
            }
          }}
        />
      </label>
      <FehlerText fehler={fehler} />
    </div>
  );
}

/** «Neue Sammlung»-Kachel: Sheet mit Namen. */
export function NeueSammlung() {
  const [offen, setOffen] = useState(false);
  const [name, setName] = useState("");
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  return (
    <>
      <button
        type="button"
        onClick={() => setOffen(true)}
        className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-sand-600 text-sm font-semibold hover:bg-sand-100"
      >
        <Icon name="plus" size={20} />
        Neue Sammlung
      </button>
      <Sheet offen={offen} onClose={() => setOffen(false)} titel="Neue Sammlung">
        <form
          className="flex flex-col gap-3 pt-2"
          onSubmit={(e) => {
            e.preventDefault();
            ausfuehren(
              () => sammlungAnlegen(name),
              () => {
                setOffen(false);
                setName("");
                router.refresh();
              },
            );
          }}
        >
          <Feld label="Name">
            <input className={eingabeClass()} value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Sommer-Garne" autoFocus />
          </Feld>
          <FehlerText fehler={fehler} />
          <Button type="submit" laedt={laeuft}>
            Sammlung anlegen
          </Button>
        </form>
      </Sheet>
    </>
  );
}

/** Sheet: in welchen Sammlungen ist dieses Garn? */
export function SammlungenWahl({ yarnId, sammlungen, drin }: { yarnId: string; sammlungen: { id: string; name: string }[]; drin: string[] }) {
  const [offen, setOffen] = useState(false);
  const [wahl, setWahl] = useState<Set<string>>(new Set(drin));
  const [neu, setNeu] = useState("");
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  return (
    <>
      <Button stil="text" className="self-start px-0 hover:bg-transparent" onClick={() => setOffen(true)}>
        <Icon name="plus" size={20} />
        {drin.length ? `In ${drin.length} ${drin.length === 1 ? "Sammlung" : "Sammlungen"}` : "Zu Sammlung hinzufügen"}
      </Button>
      <Sheet
        offen={offen}
        onClose={() => setOffen(false)}
        titel="Sammlungen"
        fuss={
          <Button
            className="w-full"
            laedt={laeuft}
            onClick={() =>
              ausfuehren(async () => {
                const ids = [...wahl];
                if (neu.trim()) {
                  const r = await sammlungAnlegen(neu);
                  if (!r.ok) return r;
                  ids.push(r.daten!.id);
                }
                return sammlungenFuerGarn(yarnId, ids);
              }, () => {
                setOffen(false);
                setNeu("");
                router.refresh();
              })
            }
          >
            Speichern
          </Button>
        }
      >
        <ul className="flex flex-col">
          {sammlungen.map((s) => (
            <li key={s.id}>
              <label className="bg-white flex min-h-12 cursor-pointer items-center gap-3 border-b border-grau-200">
                <Icon name="ordner" size={18} />
                <span className="flex-1">{s.name}</span>
                <input
                  type="checkbox"
                  className="size-5 accent-ink"
                  checked={wahl.has(s.id)}
                  onChange={(e) => {
                    const n = new Set(wahl);
                    if (e.target.checked) n.add(s.id);
                    else n.delete(s.id);
                    setWahl(n);
                  }}
                />
              </label>
            </li>
          ))}
        </ul>
        <div className="pt-3">
          <Feld label="Neue Sammlung (optional)">
            <input className={eingabeClass()} value={neu} onChange={(e) => setNeu(e.target.value)} placeholder="z. B. Sommer-Garne" />
          </Feld>
        </div>
        <FehlerText fehler={fehler} />
      </Sheet>
    </>
  );
}

/** «···»-Menü als Sheet mit Einträgen. */
export function Menue({ titel = "Mehr", children }: { titel?: string; children: (schliessen: () => void) => ReactNode }) {
  const [offen, setOffen] = useState(false);
  return (
    <>
      <IconKnopf icon="more" label={titel} onClick={() => setOffen(true)} />
      <Sheet offen={offen} onClose={() => setOffen(false)} titel={titel}>
        <div className="flex flex-col">{children(() => setOffen(false))}</div>
      </Sheet>
    </>
  );
}

export function MenueEintrag({ icon, children, onClick, href }: { icon: Parameters<typeof Icon>[0]["name"]; children: ReactNode; onClick?: () => void; href?: string }) {
  const klasse = "flex min-h-12 w-full cursor-pointer items-center gap-3 border-b border-grau-200 text-left last:border-b-0";
  return href ? (
    <Link href={href} onClick={onClick} className={klasse}>
      <Icon name={icon} size={20} />
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={klasse}>
      <Icon name={icon} size={20} />
      {children}
    </button>
  );
}

/** Löschen mit Rückfrage. */
export function LoeschenBestaetigen({
  titel,
  text,
  aktion,
  ziel,
  knopf = "Löschen",
}: {
  titel: string;
  text: string;
  aktion: () => Promise<Ergebnis<unknown>>;
  ziel: string;
  knopf?: string;
}) {
  const [offen, setOffen] = useState(false);
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  return (
    <>
      <MenueEintrag icon="loeschen" onClick={() => setOffen(true)}>
        {knopf}
      </MenueEintrag>
      <Sheet offen={offen} onClose={() => setOffen(false)} titel={titel}>
        <p className="pb-4 text-sm text-text-sekundaer">{text}</p>
        <FehlerText fehler={fehler} />
        <div className="flex flex-col gap-2 pt-2">
          <Button laedt={laeuft} onClick={() => ausfuehren(aktion, () => router.replace(ziel))}>
            {knopf}
          </Button>
          <Button stil="text" onClick={() => setOffen(false)}>
            Abbrechen
          </Button>
        </div>
      </Sheet>
    </>
  );
}

export function GarnMenue({ id, sorteName }: { id: string; sorteName: string }) {
  return (
    <Menue>
      {(zu) => (
        <>
          <MenueEintrag icon="edit" href={`/material/garn/${id}/bearbeiten`} onClick={zu}>
            Angaben bearbeiten
          </MenueEintrag>
          <LoeschenBestaetigen
            titel="Garn löschen?"
            text={`${sorteName} wird aus deinem Material entfernt. Projekte, die es verwenden, behalten ihre Angaben.`}
            aktion={() => garnLoeschen(id)}
            ziel="/material"
          />
        </>
      )}
    </Menue>
  );
}

export function SammlungMenue({ id, name }: { id: string; name: string }) {
  const [umbenennen, setUmbenennen] = useState(false);
  const [neu, setNeu] = useState(name);
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  return (
    <>
      <Menue>
        {(zu) => (
          <>
            <MenueEintrag
              icon="edit"
              onClick={() => {
                zu();
                setUmbenennen(true);
              }}
            >
              Umbenennen
            </MenueEintrag>
            <LoeschenBestaetigen
              titel="Sammlung löschen?"
              text={`«${name}» wird gelöscht. Die Garne bleiben in deinem Material.`}
              aktion={() => sammlungLoeschen(id)}
              ziel="/material"
            />
          </>
        )}
      </Menue>
      <Sheet offen={umbenennen} onClose={() => setUmbenennen(false)} titel="Sammlung umbenennen">
        <form
          className="flex flex-col gap-3 pt-2"
          onSubmit={(e) => {
            e.preventDefault();
            ausfuehren(() => sammlungUmbenennen(id, neu), () => {
              setUmbenennen(false);
              router.refresh();
            });
          }}
        >
          <Feld label="Name">
            <input className={eingabeClass()} value={neu} onChange={(e) => setNeu(e.target.value)} />
          </Feld>
          <FehlerText fehler={fehler} />
          <Button type="submit" laedt={laeuft}>
            Speichern
          </Button>
        </form>
      </Sheet>
    </>
  );
}
