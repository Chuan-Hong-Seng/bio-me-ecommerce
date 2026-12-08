/** Where the bubble sits relative to the wrapped control. */
const sides = {
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
  bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
  left: "right-full top-1/2 mr-2 -translate-y-1/2",
  right: "left-full top-1/2 ml-3 -translate-y-1/2",
};

export type TooltipSide = keyof typeof sides;

/** The bubble alone; its parent must have `group/tip relative`. */
export function TooltipBubble({ label, side = "top", className = "" }: { label: string; side?: TooltipSide; className?: string }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute z-50 rounded-md bg-ink px-2 py-1 text-[11px] leading-tight font-medium whitespace-nowrap text-white opacity-0 shadow-[0_4px_12px_rgb(28_28_26/0.2)] transition-opacity duration-150 group-hover/tip:opacity-100 group-hover/tip:delay-200 group-focus-visible/tip:opacity-100 group-has-focus-visible/tip:opacity-100 ${sides[side]} ${className}`}
    >
      {label}
    </span>
  );
}

/**
 * Small dark label shown on hover or keyboard focus, for icon-only buttons.
 * Keep the button's own aria-label; the tooltip is a visual hint.
 */
export function Tooltip({ label, side = "top", children }: { label: string; side?: TooltipSide; children: React.ReactNode }) {
  return (
    <span className="group/tip relative inline-flex">
      {children}
      <TooltipBubble label={label} side={side} />
    </span>
  );
}
