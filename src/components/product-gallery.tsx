"use client";

import Image from "next/image";
import { useState } from "react";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const src = images[active];
  const wide = src.includes("/banners/");

  return (
    <div className="flex flex-col gap-3 md:sticky md:top-32 md:self-start">
      <div className="relative aspect-square overflow-hidden rounded-[28px] bg-blush">
        <Image
          key={src}
          src={src}
          alt={name}
          fill
          priority={active === 0}
          sizes="(min-width: 768px) 600px, 100vw"
          className={`animate-pop-in ${wide ? "object-contain" : "object-cover"}`}
        />
      </div>
      {images.length > 1 && (
        <div className="flex gap-2.5" role="tablist" aria-label="Product images">
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Image ${i + 1} of ${images.length}`}
              onClick={() => setActive(i)}
              className={`press relative h-20 w-20 overflow-hidden rounded-2xl bg-blush ring-2 ring-offset-2 ring-offset-paper ${i === active ? "ring-berry" : "ring-transparent hover:ring-line"}`}
            >
              <Image src={img} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
