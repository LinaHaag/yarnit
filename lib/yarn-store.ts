import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { startbestand } from "./startbestand";
import { yarn, type Yarn } from "./yarn-schema";

/**
 * Vorläufiger Speicher: eine JSON-Datei. Wird ersetzt, sobald der Backend-/Datenbank-Anbieter
 * entschieden ist (docs/funktionen-machbarkeit.md, offene Entscheidung 4). Nur diese Datei
 * muss dann neu geschrieben werden, die Schnittstelle bleibt gleich.
 */
const DATA_FILE = process.env.YARN_DATA_FILE ?? path.join(process.cwd(), ".data", "yarns.json");

type Db = Record<string, Yarn>;

let writeQueue: Promise<unknown> = Promise.resolve();

/** Startbestand (nur lesen). Ein Garn in der eigenen Datei mit demselben Strichcode hat Vorrang. */
const SEED = startbestand();

async function load(): Promise<Db> {
  try {
    const raw = JSON.parse(await readFile(/*turbopackIgnore: true*/ DATA_FILE, "utf8")) as Record<string, unknown>;
    const db: Db = {};
    for (const [code, entry] of Object.entries(raw)) {
      const parsed = yarn.safeParse(entry);
      if (parsed.success) db[code] = parsed.data;
    }
    return db;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw err;
  }
}

async function persist(db: Db): Promise<void> {
  await mkdir(/*turbopackIgnore: true*/ path.dirname(DATA_FILE), { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  await writeFile(/*turbopackIgnore: true*/ tmp, JSON.stringify(db, null, 2) + "\n", "utf8");
  await rename(/*turbopackIgnore: true*/ tmp, DATA_FILE);
}

export async function getYarn(barcode: string): Promise<Yarn | null> {
  const db = await load();
  return db[barcode] ?? SEED[barcode] ?? null;
}

export async function listYarns(): Promise<Yarn[]> {
  return Object.values({ ...SEED, ...(await load()) });
}

/** Speichert ein neues Garn. Gibt false zurück, wenn der Strichcode schon existiert. */
export function addYarn(entry: Yarn): Promise<boolean> {
  const run = writeQueue.then(async () => {
    const db = await load();
    if (db[entry.barcode] || SEED[entry.barcode]) return false;
    db[entry.barcode] = entry;
    await persist(db);
    return true;
  });
  writeQueue = run.catch(() => {});
  return run;
}

/**
 * Korrigiert ein gespeichertes Garn. Strichcode, createdAt und source bleiben. Ein Garn aus dem Startbestand
 * wird dabei in die eigene Datei kopiert. Gibt null zurück, wenn es das Garn nicht gibt.
 */
export function updateYarn(barcode: string, fields: Omit<Yarn, "barcode" | "createdAt" | "updatedAt" | "source">): Promise<Yarn | null> {
  const run = writeQueue.then(async () => {
    const db = await load();
    const prev = db[barcode] ?? SEED[barcode];
    if (!prev) return null;
    const next: Yarn = { ...prev, ...fields, barcode, updatedAt: new Date().toISOString() };
    db[barcode] = next;
    await persist(db);
    return next;
  });
  writeQueue = run.catch(() => {});
  return run;
}
