"use client";

import { useSyncExternalStore } from "react";
import { Palette } from "lucide-react";

/*
 * Colour theme preview for design review. Pick a theme here, or open any page
 * with ?theme=a|b|c|original. Remove this switcher once a theme is chosen.
 */
export const themes = [
  { id: "a", label: "A", name: "Sage & Stone", swatch: ["#3f5a4a", "#faf8f3", "#2a2a28"] },
  { id: "b", label: "B", name: "Charcoal & Sand", swatch: ["#a65a3e", "#fbf8f3", "#2b2826"] },
  { id: "c", label: "C", name: "Deep Teal", swatch: ["#1f5f63", "#f9faf8", "#22302f"] },
  { id: "original", label: "Pink", name: "Original", swatch: ["#a3214a", "#fcf8f5", "#5c1730"] },
] as const;

const KEY = "biome-theme";
const listeners = new Set<() => void>();

/** Runs before the page paints (inlined in <head>) so the chosen theme never flashes. */
export const themeBootScript = `(function(){try{var q=new URLSearchParams(location.search).get("theme");var ok=["a","b","c","original"];if(q&&ok.indexOf(q)>-1)localStorage.setItem("${KEY}",q);var t=localStorage.getItem("${KEY}");if(t&&t!=="a"&&ok.indexOf(t)>-1)document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`;

function readTheme() {
  return document.documentElement.getAttribute("data-theme") ?? "a";
}

function setTheme(id: string) {
  if (id === "a") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", id);
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Storage blocked: the theme lasts for this page only.
  }
  listeners.forEach((l) => l());
}

export function ThemePreview() {
  const current = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    readTheme,
    () => "a",
  );
  const active = themes.find((t) => t.id === current) ?? themes[0];

  return (
    <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-pill border border-line bg-white/95 p-1 pl-3 shadow-lift backdrop-blur" role="radiogroup" aria-label="Colour theme preview">
      <Palette className="h-4 w-4 text-muted" aria-hidden />
      <span className="mr-1 hidden text-xs text-muted sm:inline">{active.name}</span>
      {themes.map((t) => {
        const on = t.id === current;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`Theme ${t.label}: ${t.name}`}
            title={t.name}
            onClick={() => setTheme(t.id)}
            className={`press flex h-9 items-center gap-1.5 rounded-pill px-2.5 text-xs font-medium ${on ? "bg-ink text-white" : "text-ink-soft hover:bg-line-soft"}`}
          >
            <span className="flex -space-x-1" aria-hidden>
              {t.swatch.map((c) => (
                <span key={c} className="h-3.5 w-3.5 rounded-full border border-white/70" style={{ background: c }} />
              ))}
            </span>
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
