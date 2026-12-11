"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowDownUp, Check, ChevronDown } from "lucide-react";

type Option<T extends string> = { id: T; label: string };

/**
 * A styled replacement for <select>: a button that opens a listbox.
 * Keyboard: Enter/Space/↓ opens, ↑↓ Home End move, Enter picks, Esc closes.
 */
export function SortMenu<T extends string>({
  value,
  options,
  onChange,
  compact = false,
}: {
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  /** Small pill for tight rows (phones). */
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const current = options.find((o) => o.id === value) ?? options[0];

  // Close when clicking anywhere else.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const show = () => {
    setActive(Math.max(0, options.findIndex((o) => o.id === value)));
    setOpen(true);
    requestAnimationFrame(() => list.current?.focus());
  };
  const pick = (i: number) => {
    onChange(options[i].id);
    setOpen(false);
    button.current?.focus();
  };

  const onListKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") setActive((i) => Math.min(options.length - 1, i + 1));
    else if (e.key === "ArrowUp") setActive((i) => Math.max(0, i - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(options.length - 1);
    else if (e.key === "Enter" || e.key === " ") pick(active);
    else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
      if (e.key === "Escape") button.current?.focus();
      return;
    } else return;
    e.preventDefault();
  };

  return (
    <div ref={root} className={compact ? "relative shrink-0" : "relative flex-1 sm:flex-none"}>
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            show();
          }
        }}
        className={`flex items-center rounded-pill border bg-white text-left transition-[border-color,box-shadow] outline-none ${
          compact ? "h-9 gap-1.5 px-3" : "h-13 w-full gap-2.5 pr-4 pl-4 sm:w-[248px] sm:pl-5"
        } ${
          open ? "border-ink shadow-[0_0_0_4px_rgb(28_28_26/0.06)]" : "border-wine/15 hover:border-wine/40 focus-visible:border-ink focus-visible:shadow-[0_0_0_4px_rgb(28_28_26/0.06)]"
        }`}
      >
        <ArrowDownUp className={`shrink-0 text-muted ${compact ? "h-3.5 w-3.5" : "h-4 w-4"}`} aria-hidden />
        <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
          {!compact && <span className="shrink-0 text-[13px] text-muted">Sort by</span>}
          <span className={`truncate font-display font-semibold text-ink ${compact ? "text-[13px]" : "text-sm"}`}>{current.label}</span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-ink-soft transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          tabIndex={-1}
          aria-label="Sort products"
          aria-activedescendant={`${id}-opt-${active}`}
          onKeyDown={onListKey}
          className="animate-pop-in absolute right-0 z-40 mt-2 w-full min-w-[248px] overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-[0_16px_40px_rgb(28_28_26/0.12)] outline-none"
        >
          {options.map((o, i) => {
            const selected = o.id === value;
            return (
              <li
                key={o.id}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-[14px] transition-colors ${
                  i === active ? "bg-blush-soft" : ""
                } ${selected ? "font-semibold text-ink" : "text-ink-soft"}`}
              >
                {o.label}
                {selected && <Check className="h-4 w-4 text-berry" strokeWidth={2.5} aria-hidden />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
