import { store } from "@/lib/store-config";

/** Text version of the BioMe logo, until a vector logo file is supplied. */
export function Wordmark({ tone = "dark", size = "md" }: { tone?: "dark" | "light"; size?: "md" | "lg" }) {
  const main = tone === "dark" ? "text-wine" : "text-white";
  const sub = tone === "dark" ? "text-rose" : "text-white/75";
  return (
    <span className="inline-flex flex-col leading-none" aria-label={`${store.name} ${store.wordmarkSub}`}>
      <span className={`font-display font-bold tracking-[-0.02em] ${main} ${size === "lg" ? "text-5xl" : "text-[26px]"}`}>
        Bio<span className="text-rose">M</span>e
      </span>
      <span className={`font-light tracking-[0.42em] ${sub} ${size === "lg" ? "mt-1 text-lg" : "mt-0.5 text-[9.5px]"}`}>{store.wordmarkSub.toUpperCase()}</span>
    </span>
  );
}
