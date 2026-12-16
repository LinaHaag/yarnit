"use server";

import { redirect } from "next/navigation";
import { adminClient, appUrl, authClient, authKonfiguriert, hatPasswort } from "@/lib/supabase-auth";
import { darfRein, KEIN_ZUGANG } from "@/lib/zugang";

/** Antwort einer Formular-Aktion: Fehlertext, eingegebene Werte (bleiben stehen) oder Erfolg. */
export type FormStatus = { fehler?: string; email?: string; name?: string; gesendet?: boolean; info?: string };

const MIN_PASSWORT = 8;
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const NICHT_EINGERICHTET: FormStatus = { fehler: "Login ist noch nicht eingerichtet (Supabase-Schlüssel fehlt). Versuch es später nochmal." };
const ZU_VIELE = "Zu viele Versuche. Warte kurz und versuch es dann nochmal.";

function istRateLimit(e: { status?: number; code?: string } | null) {
  return e?.status === 429 || e?.code === "over_request_rate_limit" || e?.code === "over_email_send_rate_limit";
}

export async function anmelden(_: FormStatus, form: FormData): Promise<FormStatus> {
  if (!authKonfiguriert()) return { ...NICHT_EINGERICHTET, email: text(form, "email") || undefined };
  const email = text(form, "email");
  const password = String(form.get("passwort") ?? "");
  if (!emailOk(email) || !password) return { email, fehler: "Bitte E-Mail und Passwort eingeben." };
  if (!darfRein(email)) return { email, fehler: KEIN_ZUGANG };
  const supabase = await authClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (istRateLimit(error)) return { email, fehler: ZU_VIELE };
    if (error.code === "email_not_confirmed") return { email, fehler: "Bitte bestätige zuerst deine E-Mail – der Link ist in deinem Postfach." };
    // Absichtlich ohne Hinweis, ob es die E-Mail gibt.
    return { email, fehler: "E-Mail oder Passwort stimmt nicht. Versuch es nochmal." };
  }
  redirect("/");
}

export async function registrieren(_: FormStatus, form: FormData): Promise<FormStatus> {
  if (!authKonfiguriert()) return { ...NICHT_EINGERICHTET, email: text(form, "email") || undefined };
  const name = text(form, "name");
  const email = text(form, "email");
  const password = String(form.get("passwort") ?? "");
  if (!name) return { name, email, fehler: "Bitte gib einen Namen ein." };
  if (!emailOk(email)) return { name, email, fehler: "Bitte gib eine gültige E-Mail ein." };
  if (password.length < MIN_PASSWORT) return { name, email, fehler: `Das Passwort braucht mindestens ${MIN_PASSWORT} Zeichen.` };
  if (!darfRein(email)) return { name, email, fehler: KEIN_ZUGANG };
  const supabase = await authClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: `${await appUrl()}/auth/callback` },
  });
  if (error) {
    if (istRateLimit(error)) return { name, email, fehler: ZU_VIELE };
    if (error.code === "weak_password") return { name, email, fehler: "Das Passwort ist zu schwach. Nimm ein längeres." };
    // Gibt es die E-Mail schon, antworten wir wie bei einer neuen Registrierung – sonst verrät die App, wer ein Konto hat.
    if (error.code === "user_already_exists" || error.code === "email_exists") return { email, gesendet: true };
    return { name, email, fehler: "Das Konto konnte nicht erstellt werden. Versuch es nochmal." };
  }
  // Ist in Supabase «Confirm email» an, gibt es noch keine Sitzung: erst Mail bestätigen.
  if (!data.session) return { email, gesendet: true };
  redirect("/");
}

export async function passwortVergessen(_: FormStatus, form: FormData): Promise<FormStatus> {
  if (!authKonfiguriert()) return { ...NICHT_EINGERICHTET, email: text(form, "email") || undefined };
  const email = text(form, "email");
  if (!emailOk(email)) return { email, fehler: "Bitte gib eine gültige E-Mail ein." };
  const supabase = await authClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await appUrl()}/auth/callback?weiter=/passwort-neu`,
  });
  if (istRateLimit(error)) return { email, fehler: ZU_VIELE };
  // Immer dieselbe Antwort, auch wenn es kein Konto gibt.
  return { email, gesendet: true };
}

export async function neuesPasswort(_: FormStatus, form: FormData): Promise<FormStatus> {
  if (!authKonfiguriert()) return { ...NICHT_EINGERICHTET, email: text(form, "email") || undefined };
  const password = String(form.get("passwort") ?? "");
  const wiederholt = String(form.get("passwort2") ?? "");
  if (password.length < MIN_PASSWORT) return { fehler: `Das Passwort braucht mindestens ${MIN_PASSWORT} Zeichen.` };
  if (password !== wiederholt) return { fehler: "Die beiden Passwörter sind nicht gleich." };
  const supabase = await authClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { fehler: "Der Link ist abgelaufen. Fordere unter «Passwort vergessen?» einen neuen an." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { fehler: error.code === "same_password" ? "Das ist dein bisheriges Passwort. Nimm ein neues." : "Das Passwort konnte nicht gespeichert werden." };
  redirect("/");
}

export async function passwortAendern(_: FormStatus, form: FormData): Promise<FormStatus> {
  if (!authKonfiguriert()) return { ...NICHT_EINGERICHTET, email: text(form, "email") || undefined };
  const alt = String(form.get("aktuell") ?? "");
  const password = String(form.get("passwort") ?? "");
  const wiederholt = String(form.get("passwort2") ?? "");
  const supabase = await authClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) redirect("/login");
  if (password.length < MIN_PASSWORT) return { fehler: `Das neue Passwort braucht mindestens ${MIN_PASSWORT} Zeichen.` };
  if (password !== wiederholt) return { fehler: "Die beiden neuen Passwörter sind nicht gleich." };
  const pruefung = await supabase.auth.signInWithPassword({ email: data.user.email, password: alt });
  if (pruefung.error) return { fehler: istRateLimit(pruefung.error) ? ZU_VIELE : "Das aktuelle Passwort stimmt nicht." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { fehler: error.code === "same_password" ? "Das neue Passwort ist gleich wie das alte." : "Das Passwort konnte nicht gespeichert werden." };
  return { info: "Dein Passwort ist geändert." };
}

export async function mitAnbieter(form: FormData) {
  if (!authKonfiguriert()) redirect("/login?fehler=anbieter");
  const anbieter = form.get("anbieter") === "apple" ? "apple" : "google";
  const supabase = await authClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: anbieter,
    options: { redirectTo: `${await appUrl()}/auth/callback` },
  });
  if (error || !data.url) redirect(`/login?fehler=anbieter`);
  redirect(data.url);
}

export async function abmelden() {
  if (!authKonfiguriert()) redirect("/login");
  const supabase = await authClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function kontoLoeschen(_: FormStatus, form: FormData): Promise<FormStatus> {
  if (!authKonfiguriert()) return { ...NICHT_EINGERICHTET, email: text(form, "email") || undefined };
  const supabase = await authClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  if (hatPasswort(data.user)) {
    // Konto mit Passwort: zur Sicherheit noch einmal das Passwort prüfen.
    const pruefung = await supabase.auth.signInWithPassword({ email: data.user.email!, password: String(form.get("passwort") ?? "") });
    if (pruefung.error) return { fehler: istRateLimit(pruefung.error) ? ZU_VIELE : "Das Passwort stimmt nicht." };
  } else if (text(form, "bestaetigung").toUpperCase() !== "LÖSCHEN") {
    // Nur Apple / Google, kein Passwort: «LÖSCHEN» eintippen.
    return { fehler: "Bitte tippe LÖSCHEN ein, um zu bestätigen." };
  }
  // Fotos und PDFs zuerst löschen (Tabellen hängen am Konto und werden von Supabase mitgelöscht).
  await loescheDateien(data.user.id).catch(() => {});
  const { error } = await adminClient().auth.admin.deleteUser(data.user.id);
  if (error) return { fehler: "Das Konto konnte nicht gelöscht werden. Versuch es später nochmal." };
  await supabase.auth.signOut();
  redirect("/login?geloescht=1");
}

/** Alle Dateien der Person im Bucket «yarnit» (Ordner <user_id>/…, auch Unterordner). */
async function loescheDateien(userId: string) {
  const speicher = adminClient().storage.from("yarnit");
  const pfade: string[] = [];
  const ordner = [userId];
  while (ordner.length) {
    const o = ordner.pop()!;
    const { data } = await speicher.list(o, { limit: 1000 });
    for (const e of data ?? []) (e.id ? pfade : ordner).push(`${o}/${e.name}`);
  }
  for (let i = 0; i < pfade.length; i += 100) await speicher.remove(pfade.slice(i, i + 100));
}
