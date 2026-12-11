import type { ReactNode } from "react";
import { TabBar } from "./interaktiv";

/**
 * Handy-Spalte (max. 430 px, nur mobile). `tabBar`: Tab-Bar unten (alle Tab-Bereiche, auch Detail-Screens).
 * Vollbild-Flows (Scan, Pattern erfassen, Arbeitsmodus, Login) haben keine Tab-Bar.
 */
export function Seite({ children, tabBar = true, grau = false }: { children: ReactNode; tabBar?: boolean; grau?: boolean }) {
  return (
    <div className="flex flex-1 justify-center">
      <div className={`flex min-h-dvh w-full max-w-[430px] flex-col ${grau ? "bg-grau-50" : "bg-white"}`}>
        <main className="flex flex-1 flex-col">{children}</main>
        {tabBar && <TabBar />}
      </div>
    </div>
  );
}
