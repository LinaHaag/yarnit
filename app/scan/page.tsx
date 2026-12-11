import type { Metadata } from "next";
import Scanner from "./scanner";

export const metadata: Metadata = { title: "Wolle scannen – Yarnit" };

export default function ScanPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-semibold">Wolle scannen</h1>
      <Scanner />
    </main>
  );
}
