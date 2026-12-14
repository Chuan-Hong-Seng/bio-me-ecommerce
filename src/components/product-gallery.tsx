"use client";

import Image from "next/image";
import type { PointerEvent } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";

const arrow =
  "absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-wine/10 bg-white/95 text-wine shadow-[0_2px_8px_rgb(0_0_0/0.08)] transition hover:bg-white";

/** Square main image (preserve the full photo at any aspect ratio) with a thumbnail rail. */
export function ProductGallery({ images, name, tint }: { images: string[]; name: string; tint: string }) {
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const zoomPoint = useRef<{ x: number; y: number } | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const lastTap = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTouchZoom = useRef(-Infinity);
  const src = images[active];

  function toggleZoomAt(clientX: number, clientY: number) {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const bounds = viewport.getBoundingClientRect();
    zoomPoint.current = zoom === 1 ? {
      x: (viewport.scrollLeft + clientX - bounds.left) / viewport.scrollWidth,
      y: (viewport.scrollTop + clientY - bounds.top) / viewport.scrollHeight,
    } : null;
    setZoom(zoom === 1 ? 2 : 1);
  }

  function onTouchTap(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) {
      lastTap.current = null;
      return;
    }

    const tap = { x: event.clientX, y: event.clientY, time: performance.now() };
    const previous = lastTap.current;
    if (previous && tap.time - previous.time < 325 && Math.hypot(tap.x - previous.x, tap.y - previous.y) < 30) {
      lastTap.current = null;
      lastTouchZoom.current = tap.time;
      toggleZoomAt(tap.x, tap.y);
    } else {
      lastTap.current = tap;
    }
  }

  useLayoutEffect(() => {
    if (!zoomOpen) return;
    const dialog = dialogRef.current;
    if (!dialog?.open) dialog?.showModal();
    const viewport = viewportRef.current;
    if (viewport) {
      const { x, y } = zoomPoint.current ?? { x: 0.5, y: 0.5 };
      zoomPoint.current = null;
      viewport.scrollTo({
        left: viewport.scrollWidth * x - viewport.clientWidth / 2,
        top: viewport.scrollHeight * y - viewport.clientHeight / 2,
      });
    }
  }, [zoomOpen, zoom, active]);

  const closeZoom = () => dialogRef.current?.close();
  const zoomButton = "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line/70 bg-white/95 text-wine shadow-card hover:border-berry focus-visible:outline-2 focus-visible:outline-berry disabled:opacity-40";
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
              <Image src={img} alt="" fill sizes="84px" className="object-contain" />
            </button>
          ))}
        </div>
      )}
      <div className={`group relative aspect-square min-w-0 flex-1 overflow-hidden rounded-[28px] ${tint}`}>
        <button
          type="button"
          aria-label={`Zoom in on ${name} image`}
          aria-haspopup="dialog"
          onClick={() => { setZoom(1); setZoomOpen(true); }}
          className="absolute inset-0 cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-berry"
        >
          <Image
            key={src}
            src={src}
            alt=""
            fill
            priority={active === 0}
            sizes="(min-width: 1024px) 640px, 100vw"
            className="animate-pop-in object-contain"
          />
          <span className="absolute bottom-4 left-4 flex size-11 items-center justify-center rounded-full bg-white/95 text-wine shadow-card">
            <ZoomIn className="size-5" aria-hidden />
          </span>
        </button>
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
      <dialog
        ref={dialogRef}
        aria-label={`Product image zoom for ${name}`}
        onClose={() => {
          touchStart.current = null;
          lastTap.current = null;
          setZoomOpen(false);
        }}
        onKeyDown={(event) => {
          if (!many || event.target === viewportRef.current) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            go(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-paper p-0 text-ink"
      >
        {zoomOpen && (
          <div className="relative h-full">
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 px-3 pt-[max(12px,env(safe-area-inset-top))] sm:px-6 sm:pt-5">
              <p aria-live="polite" className="rounded-full bg-white/95 px-3 py-2 text-sm font-semibold tabular-nums text-wine">
                {active + 1} / {images.length}
              </p>
              <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
                <button type="button" onClick={() => setZoom((value) => Math.min(3, value + 0.5))} disabled={zoom === 3} className={zoomButton} aria-label="Zoom in">
                  <ZoomIn className="size-5" aria-hidden />
                </button>
                <button type="button" onClick={() => setZoom((value) => Math.max(1, value - 0.5))} disabled={zoom === 1} className={zoomButton} aria-label="Zoom out">
                  <ZoomOut className="size-5" aria-hidden />
                </button>
                <button type="button" onClick={closeZoom} className={zoomButton} aria-label="Close image zoom">
                  <X className="size-5" aria-hidden />
                </button>
              </div>
            </div>
            <div
              ref={viewportRef}
              role="region"
              aria-label="Zoomed image. Double-click or double-tap to zoom. Scroll to pan."
              tabIndex={0}
              onDoubleClick={(event) => {
                if (performance.now() - lastTouchZoom.current > 500) toggleZoomAt(event.clientX, event.clientY);
              }}
              onPointerDown={(event) => {
                if (event.pointerType === "touch" && event.isPrimary) {
                  touchStart.current = { x: event.clientX, y: event.clientY };
                } else if (event.pointerType === "touch") {
                  touchStart.current = null;
                  lastTap.current = null;
                }
              }}
              onPointerUp={onTouchTap}
              onPointerCancel={() => { touchStart.current = null; lastTap.current = null; }}
              className={`no-scrollbar absolute inset-0 touch-manipulation select-none overflow-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-berry ${zoom === 1 ? "cursor-zoom-in" : "cursor-zoom-out"}`}
            >
              <div className="relative" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
                <div className="absolute inset-x-5 inset-y-16 sm:inset-x-20">
                  <Image src={src} alt={name} fill sizes="1600px" className="object-contain" draggable={false} />
                </div>
              </div>
            </div>
            {many && (
              <>
                <button type="button" onClick={() => go(-1)} className={`absolute top-1/2 left-2 -translate-y-1/2 sm:left-6 ${zoomButton}`} aria-label="Previous zoom image">
                  <ChevronLeft className="size-5" aria-hidden />
                </button>
                <button type="button" onClick={() => go(1)} className={`absolute top-1/2 right-2 -translate-y-1/2 sm:right-6 ${zoomButton}`} aria-label="Next zoom image">
                  <ChevronRight className="size-5" aria-hidden />
                </button>
              </>
            )}
            <output className="sr-only" aria-live="polite">{zoom * 100}% zoom</output>
          </div>
        )}
      </dialog>
    </div>
  );
}
