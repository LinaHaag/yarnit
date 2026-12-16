import type { ReactNode } from "react";
import { TabBar } from "./interaktiv";

/**
 * Handy-Spalte (max. 430 px, nur mobile). `tabBar`: Tab-Bar unten (alle Tab-Bereiche, auch Detail-Screens).
 * Vollbild-Flows (Scan, Pattern erfassen, Arbeitsmodus, Login) haben keine Tab-Bar.
 */
/** `grau` stammt aus dem Lo-Fi; im Hi-Fi haben alle Screens den Creme-Hintergrund. */
export function Seite({ children, tabBar = true }: { children: ReactNode; tabBar?: boolean; grau?: boolean }) {
  return (
    <div className="flex flex-1 justify-center">
      <div className="flex min-h-dvh w-full max-w-[430px] flex-col bg-creme-50">
        <main className="flex flex-1 flex-col">{children}</main>
        {tabBar && <TabBar />}
      </div>
    </div>
  );
}
