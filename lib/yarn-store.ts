import "server-only";
import * as datei from "./yarn-store-datei";
import * as supabase from "./yarn-store-supabase";
import type { Yarn } from "./yarn-schema";

/**
 * Wolldatenbank. Sind SUPABASE_URL und SUPABASE_SECRET_KEY gesetzt, liegt sie in Supabase (live),
 * sonst in .data/yarns.json plus Startbestand (lokal ohne Konto). Die Schnittstelle ist für beide gleich.
 */
const store = supabase.istKonfiguriert() ? supabase : datei;

export type YarnFieldsUpdate = Omit<Yarn, "barcode" | "createdAt" | "updatedAt" | "source">;

export const getYarn: (barcode: string) => Promise<Yarn | null> = store.getYarn;
export const listYarns: () => Promise<Yarn[]> = store.listYarns;
/** Speichert ein neues Garn. Gibt false zurück, wenn der Strichcode schon existiert. */
export const addYarn: (entry: Yarn) => Promise<boolean> = store.addYarn;
/** Korrigiert ein gespeichertes Garn. Gibt null zurück, wenn es das Garn nicht gibt. */
export const updateYarn: (barcode: string, fields: YarnFieldsUpdate) => Promise<Yarn | null> = store.updateYarn;
