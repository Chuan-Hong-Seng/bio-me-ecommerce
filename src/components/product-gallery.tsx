"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const arrow =
  "absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-wine/10 bg-white/95 text-wine shadow-[0_2px_8px_rgb(0_0_0/0.08)] transition hover:bg-white";

/** Square main image (photos are square, so nothing is cropped) with a thumbnail rail. */
export function ProductGallery({ images, name, tint }: { images: string[]; name: string; tint: string }) {
  const [active, setActive] = useState(0);
  const src = images[active];
  const many = images.length > 1;
  const go = (step: number) => setActive((i) => (i + step + images.length) % images.length);

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row md:gap-4 lg:sticky lg:top-32 lg:self-start">
      {many && (
        <div className="no-scrollbar flex gap-2.5 overflow-x-auto md:w-[84px] md:shrink-0 md:flex-col md:overflow-visible" role="tablist" aria-label="Product images">
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Image ${i + 1} of ${images.length}`}
              onClick={() => setActive(i)}
              className={`relative aspect-square w-[68px] shrink-0 overflow-hidden rounded-2xl border-2 bg-white transition md:w-full ${
                i === active ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <Image src={img} alt="" fill sizes="84px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className={`group relative aspect-square min-w-0 flex-1 overflow-hidden rounded-[28px] ${tint}`}>
        <Image
          key={src}
          src={src}
          alt={name}
          fill
          priority={active === 0}
          sizes="(min-width: 1024px) 640px, 100vw"
          className={`animate-pop-in ${src.includes("/banners/") ? "object-contain" : "object-cover"}`}
        />
        {many && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous image" className={`${arrow} left-3 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100`}>
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next image" className={`${arrow} right-3 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100`}>
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
            <span className="absolute right-4 bottom-4 rounded-pill bg-white/95 px-3 py-1 font-display text-xs font-medium text-wine tabular-nums shadow-[0_1px_4px_rgb(0_0_0/0.08)]">
              {active + 1} / {images.length}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
