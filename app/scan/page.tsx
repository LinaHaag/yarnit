import type { Metadata } from "next";
import Scanner from "./scanner";

export const metadata: Metadata = { title: "Wolle scannen – Yarnit" };

/** Mobile-first: auf breiten Bildschirmen als Handy-Spalte in der Mitte. */
export default function ScanPage() {
  return (
    <div className="flex flex-1 justify-center bg-hintergrund-gedaempft">
      <div className="flex w-full max-w-[430px] flex-col">
        <Scanner />
      </div>
    </div>
  );
}
