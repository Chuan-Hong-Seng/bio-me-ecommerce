/**
 * The BioMe leaf-and-dots mark, drawn as a CSS mask so it takes the current
 * text colour (and so follows every colour theme). Size it with width classes;
 * the 250:181 ratio is kept.
 */
export function BrandMark({ className = "w-6" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block aspect-[250/181] shrink-0 bg-current [mask:url(/images/brand/mark.png)_center/contain_no-repeat] ${className}`}
    />
  );
}

/** Small uppercase label with the mark in front, used above section headings. */
export function BrandEyebrow({ children, className = "text-berry" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xs font-semibold tracking-[0.16em] md:text-[13px] ${className}`}>
      <BrandMark className="w-5" />
      {children}
    </span>
  );
}
