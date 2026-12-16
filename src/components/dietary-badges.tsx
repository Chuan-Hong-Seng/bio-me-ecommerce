import { Ban, Leaf, Sprout, Wheat } from "lucide-react";

/** Icons for known badges; any other badge uses the leaf. */
export const dietaryIcons: Record<string, typeof Leaf> = {
  "Zero sugar": Leaf,
  Vegan: Sprout,
  "Gelatin free": Ban,
  "Gluten free": Wheat,
};

export function DietaryBadges({ items, tone = "light" }: { items: string[]; tone?: "light" | "dark" }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((b) => {
        const Icon = dietaryIcons[b] ?? Leaf;
        return (
          <li
            key={b}
            className={`flex items-center gap-2 rounded-pill border px-3.5 py-2 text-xs font-semibold tracking-wide ${ tone === "dark" ? "border-white/25 text-white" : "border-line bg-white text-wine" }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            {b}
          </li>
        );
      })}
    </ul>
  );
}
