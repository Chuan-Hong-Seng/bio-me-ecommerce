"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff, Maximize2, X } from "lucide-react";
import { Tooltip } from "./tooltip";

/** Site images go through next/image; any other admin-supplied URL is shown as is. */
function Picture({ src, sizes, className, priority = false }: { src: string; sizes: string; className: string; priority?: boolean }) {
  return src.startsWith("/") ? (
    <Image src={src} alt="" fill sizes={sizes} priority={priority} className={className} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- admin-supplied URL on any host
    <img src={src} alt="" className={`absolute inset-0 h-full w-full ${className}`} />
  );
}

const arrow =
  "absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_2px_8px_rgb(0_0_0/0.12)] transition hover:bg-white focus-visible:opacity-100";

/** Large image with a thumbnail strip; click the image to view it full screen. */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl bg-blush-soft text-[13px] text-muted">
        <ImageOff className="h-6 w-6" aria-hidden />
        No images yet
      </div>
    );
  }

  const current = Math.min(index, images.length - 1);
  const go = (step: number) => setIndex((current + step + images.length) % images.length);
  const many = images.length > 1;
  const onKey = (e: React.KeyboardEvent) => {
    if (!many) return;
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  };

  return (
    <div className="flex flex-col gap-3" onKeyDown={onKey}>
      <div className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-line-soft bg-[#fafaf6]">
        <button type="button" onClick={() => dialog.current?.showModal()} aria-label={`View ${name} image ${current + 1} full screen`} className="absolute inset-0 cursor-zoom-in">
          <Picture key={images[current]} src={images[current]} sizes="(min-width: 1024px) 720px, 100vw" priority className="object-contain p-4" />
        </button>
        {current === 0 && <span className="absolute top-3 left-3 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-medium text-white">Main image</span>}
        <span className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-2">
          {many && (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium text-ink tabular-nums shadow-[0_1px_4px_rgb(0_0_0/0.1)]">
              {current + 1} / {images.length}
            </span>
          )}
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-ink opacity-0 shadow-[0_1px_4px_rgb(0_0_0/0.1)] transition-opacity group-hover:opacity-100">
            <Maximize2 className="h-3.5 w-3.5" aria-hidden />
          </span>
        </span>
        {many && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous image" className={`${arrow} left-3 opacity-0 group-hover:opacity-100`}>
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next image" className={`${arrow} right-3 opacity-0 group-hover:opacity-100`}>
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </>
        )}
      </div>

      {many && (
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === current ? "true" : undefined}
                className={`relative block h-[72px] w-[72px] overflow-hidden rounded-lg border bg-[#fafaf6] transition ${
                  i === current ? "border-berry-deep ring-2 ring-berry-deep/20" : "border-line-soft opacity-70 hover:opacity-100"
                }`}
              >
                <Picture src={src} sizes="72px" className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-0 h-[100svh] max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-ink/90"
      >
        <div className="relative flex h-full w-full items-center justify-center p-6 md:p-14" onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
          <div className="relative h-full max-h-[86svh] w-full max-w-[86svh]">
            <Picture key={`full-${images[current]}`} src={images[current]} sizes="90vw" className="object-contain" />
          </div>
          <span className="absolute top-5 left-6 text-[13px] text-white/70 tabular-nums">
            {name} · {current + 1} / {images.length}
          </span>
          <span className="absolute top-4 right-4">
            <Tooltip label="Close" side="left">
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </Tooltip>
          </span>
          {many && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label="Previous image" className={`${arrow} left-4`}>
                <ChevronLeft className="h-5 w-5" aria-hidden />
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Next image" className={`${arrow} right-4`}>
                <ChevronRight className="h-5 w-5" aria-hidden />
              </button>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
