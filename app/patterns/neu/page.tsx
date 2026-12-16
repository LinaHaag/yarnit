import type { Metadata } from "next";
import { sitzung } from "@/lib/daten";
import PatternErfassen from "./erfassen";

export const metadata: Metadata = { title: "Pattern erfassen – Yarnit" };
export const instant = false;

/** Vollbild-Flow ohne Tab-Bar. */
export default async function PatternNeuSeite() {
  await sitzung();
  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-[430px] flex-col bg-creme-50">
        <PatternErfassen />
      </div>
    </div>
  );
}
