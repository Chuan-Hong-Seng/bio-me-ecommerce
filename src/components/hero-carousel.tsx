"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

export type HeroSlide = {
  href: string;
  img: string;
  /** Corner card, e.g. ["NEW", "LAUNCH"]. */
  badge?: string[];
  /** Pill at top-left of the centre slide. */
  label?: string;
  eyebrow: string;
  title: string;
  sub: string;
};

const INTERVAL = 7000;

/* Autoplay only on larger screens for people who haven't asked for less motion; phones start paused. */
const AUTOPLAY_QUERY = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
function useAutoplayDefault() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(AUTOPLAY_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(AUTOPLAY_QUERY).matches,
    () => false,
  );
}
const GAP = 24;
const EASE = "cubic-bezier(0.22, 0.8, 0.24, 1)";

/** Centre-focused card carousel: the active slide is larger, neighbours peek in. Drag or swipe to move. */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const n = slides.length;
  const maxOff = Math.floor(n / 2);
  const minOff = maxOff - n + 1;

  const [{ active, dir }, setPos] = useState({ active: 0, dir: 1 });
  // null until the shopper presses play/pause; then their choice wins.
  const [userPlaying, setUserPlaying] = useState<boolean | null>(null);
  const autoplayDefault = useAutoplayDefault();
  const playing = userPlaying ?? autoplayDefault;
  const [hovering, setHovering] = useState(false);
  const [dragDx, setDragDx] = useState<number | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; t: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const go = (d: number) => setPos((p) => ({ active: (p.active + d + n) % n, dir: d > 0 ? 1 : -1 }));
  const goTo = (i: number) => setPos((p) => ({ active: i, dir: i > p.active ? 1 : -1 }));

  useEffect(() => {
    if (!playing || hovering || dragDx !== null) return;
    const t = setTimeout(() => setPos((p) => ({ active: (p.active + 1) % n, dir: 1 })), INTERVAL);
    return () => clearTimeout(t);
  }, [active, playing, hovering, dragDx, n]);

  const slideWidth = () => trackRef.current?.querySelector<HTMLElement>("[data-slide]")?.offsetWidth ?? 500;

  // Two-finger trackpad swipe arrives as horizontal wheel events: follow it like a drag,
  // then settle once the gesture (including momentum) goes quiet.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let dx = 0;
    let active = false;
    let settled = false;
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const width = () => el.querySelector<HTMLElement>("[data-slide]")?.offsetWidth ?? 500;

    const finish = () => {
      active = false;
      const w = width();
      let steps = Math.round(-dx / (w + GAP));
      if (steps === 0 && Math.abs(dx) > w * 0.15) steps = dx < 0 ? 1 : -1;
      steps = Math.max(-1, Math.min(1, steps));
      setDragDx(null);
      if (steps) setPos((p) => ({ active: (p.active + steps + n) % n, dir: steps }));
      dx = 0;
      // Ignore the tail of the momentum scroll so one swipe moves one slide.
      settled = true;
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical scroll: let the page scroll
      e.preventDefault(); // also stops the browser's swipe-back gesture
      clearTimeout(quiet);
      quiet = setTimeout(() => {
        if (active) finish();
        settled = false;
      }, 140);
      if (settled) return;
      active = true;
      dx -= e.deltaX;
      const w = width();
      // Past one full card, commit straight away instead of waiting for the gesture to end.
      if (Math.abs(dx) > w * 0.6) {
        finish();
        return;
      }
      setDragDx(dx);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      clearTimeout(quiet);
    };
  }, [n]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // Left button, or right button: a two-finger press-and-drag on a Mac trackpad is a right-button drag.
    if (e.button !== 0 && e.button !== 2) return;
    // With two fingers on a touch screen, follow the first one only.
    if (drag.current) return;
    // A right-button drag never fires "click", so clear any leftover block from the last drag.
    suppressClick.current = false;
    drag.current = { id: e.pointerId, x: e.clientX, t: performance.now(), moved: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.moved) setDragDx(dx);
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d && e.pointerId !== d.id) return;
    drag.current = null;
    if (!d?.moved) return;
    const dx = e.clientX - d.x;
    const velocity = dx / Math.max(1, performance.now() - d.t); // px per ms
    const w = slideWidth();
    // Move one slide per card width dragged; a quick flick also counts.
    let steps = Math.round(-dx / (w + GAP));
    if (steps === 0 && (Math.abs(dx) > w * 0.15 || Math.abs(velocity) > 0.45)) steps = dx < 0 ? 1 : -1;
    steps = Math.max(-2, Math.min(2, steps));
    suppressClick.current = true;
    setDragDx(null);
    if (steps) go(steps);
  };

  const dragging = dragDx !== null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="flex flex-col items-center gap-5 overflow-hidden pb-2 pt-6 md:pt-8"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
    >
      <div
        ref={trackRef}
        className={`relative h-[440px] w-full touch-pan-y select-none overscroll-x-none md:h-[640px] ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
        style={{ ["--w" as string]: "min(78vw, 560px)" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        // A two-finger press opens the context menu on a Mac; keep it closed so the press can drag the slides.
        onContextMenu={(e) => e.preventDefault()}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            suppressClick.current = false;
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        {slides.map((s, i) => {
          let off = (((i - active) % n) + n) % n;
          if (off > maxOff) off -= n;
          const isActive = off === 0;
          // A slide that just wrapped from one end to the other jumps instead of flying across.
          const wrapped = (dir === 1 && off === maxOff) || (dir === -1 && off === minOff);
          const hidden = Math.abs(off) > 2;
          // While dragging, cards grow or shrink as they approach the centre.
          const pos = off + (dragDx ?? 0) / 580;
          const scale = 1 - Math.min(1, Math.abs(pos)) * 0.1;
          return (
            <div
              key={s.href}
              data-slide
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}`}
              aria-hidden={!isActive}
              className="absolute left-1/2 top-0 h-full w-[var(--w)]"
              style={{
                transform: `translateX(calc(-50% + ${off} * (var(--w) + ${GAP}px) + ${dragDx ?? 0}px)) scale(${dragging ? scale : isActive ? 1 : 0.9})`,
                opacity: hidden ? 0 : 1,
                zIndex: 10 - Math.abs(off),
                transition: dragging || wrapped ? "none" : `transform 600ms ${EASE}, opacity 400ms ease`,
              }}
            >
              <Link
                href={s.href}
                tabIndex={isActive ? 0 : -1}
                onClick={(e) => {
                  if (!isActive) {
                    e.preventDefault();
                    goTo(i);
                  }
                }}
                draggable={false}
                className="relative block h-full overflow-hidden rounded-[28px] bg-wine shadow-lift"
              >
                <Image src={s.img} alt="" fill priority={Math.abs(off) <= 1} sizes="(min-width: 768px) 560px, 78vw" className="pointer-events-none object-cover" draggable={false} />
                <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_38%,color-mix(in_oklab,var(--color-wine-deep)_88%,transparent)_100%)]" />
                {s.label && (
                  <span
                    className={`absolute left-4 top-4 rounded-pill bg-sun px-3.5 py-1.5 font-display text-xs font-medium tracking-[0.08em] text-wine transition-opacity duration-300 md:left-5 md:top-5 md:text-sm ${ isActive ? "opacity-100" : "opacity-0" }`}
                  >
                    {s.label}
                  </span>
                )}
                {s.badge && (
                  <span className="absolute right-4 top-4 flex flex-col items-center rounded-2xl bg-white/92 px-3.5 py-2.5 text-center font-display font-medium leading-tight text-wine shadow-card md:right-5 md:top-5 md:px-5 md:py-3.5">
                    {s.badge.map((b, j) => (
                      <span key={b} className={j === s.badge!.length - 1 && s.badge!.length > 2 ? "text-2xl md:text-3xl" : "text-xs tracking-[0.1em] md:text-sm"}>
                        {b}
                      </span>
                    ))}
                  </span>
                )}
                <span className="absolute inset-x-5 bottom-6 flex flex-col items-center text-center text-white md:bottom-9">
                  <span className="font-display text-xs font-bold tracking-[0.18em] md:text-sm">{s.eyebrow}</span>
                  <span className="mt-1 font-serif text-[26px] font-medium leading-[1.05] tracking-[-0.01em] md:text-[38px]">{s.title}</span>
                  <span className="mt-2 font-display text-xs font-bold tracking-[0.12em] text-white/90 md:text-sm">{s.sub}</span>
                </span>
              </Link>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2.5">
        <button type="button" onClick={() => go(-1)} aria-label="Previous slide" className="press flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white text-wine hover:border-wine">
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setUserPlaying(!playing)}
          aria-label={playing ? "Pause slides" : "Play slides"}
          className="press flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white text-wine hover:border-wine"
        >
          {playing ? <Pause className="h-4 w-4 fill-wine" aria-hidden /> : <Play className="h-4 w-4 fill-wine" aria-hidden />}
        </button>
        <span className="flex h-12 min-w-[72px] items-center justify-center rounded-full border border-line bg-white px-4 font-display font-bold tabular-nums text-wine" aria-live="polite">
          {active + 1} / {n}
        </span>
        <button type="button" onClick={() => go(1)} aria-label="Next slide" className="press flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white text-wine hover:border-wine">
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {slides.map((s, i) => (
          <span key={s.href} className={`h-1.5 rounded-pill transition-all duration-300 ${i === active ? "w-6 bg-berry" : "w-1.5 bg-line"}`} />
        ))}
      </div>
    </section>
  );
}
