import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { aktuellePerson } from "@/lib/supabase-auth";
import { AuthSeite } from "../bausteine";
import { NeuesPasswortFormular } from "../formulare";

export const metadata: Metadata = { title: "Neues Passwort – Yarnit" };

/** Erreichbar über den Link aus der Mail (/auth/callback meldet vorher an). */
export default async function NeuesPasswortSeite() {
  const person = await aktuellePerson();
  if (!person) redirect("/login?fehler=link");
  return (
    <AuthSeite titel="Neues Passwort">
      <NeuesPasswortFormular email={person.email ?? ""} />
    </AuthSeite>
  );
}
