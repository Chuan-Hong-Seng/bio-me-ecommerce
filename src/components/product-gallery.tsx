"use client";

import Image from "next/image";
import { useState } from "react";

/** Vertical thumbnail rail (sideways on phones) beside a large image. */
export function ProductGallery({ images, name, tint }: { images: string[]; name: string; tint: string }) {
  const [active, setActive] = useState(0);
  const src = images[active];
  const wide = src.includes("/banners/");

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row md:gap-4 lg:sticky lg:top-32 lg:self-start">
      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2.5 overflow-x-auto md:w-[100px] md:shrink-0 md:flex-col md:overflow-visible" role="tablist" aria-label="Product images">
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Image ${i + 1} of ${images.length}`}
              onClick={() => setActive(i)}
              className={`relative aspect-[5/6] w-[76px] shrink-0 overflow-hidden rounded-xl border-2 bg-white md:w-full ${i === active ? "border-berry" : "border-line hover:border-rose"}`}
            >
              <Image src={img} alt="" fill sizes="100px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className={`relative aspect-[5/6] min-w-0 flex-1 overflow-hidden ${tint}`}>
        <Image
          key={src}
          src={src}
          alt={name}
          fill
          priority={active === 0}
          sizes="(min-width: 1024px) 640px, 100vw"
          className={`animate-pop-in ${wide ? "object-contain" : "object-cover"}`}
        />
      </div>
    </div>
  );
}
