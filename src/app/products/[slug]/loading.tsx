/** Placeholder while a product page streams in. */
export default function LoadingProduct() {
  return (
    <main className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 pb-20 pt-12 sm:px-6 md:grid-cols-[1.05fr_1fr] md:gap-12 md:pt-16" aria-busy="true">
      <div className="aspect-square animate-pulse rounded-[28px] bg-blush" />
      <div className="flex flex-col gap-4">
        <div className="h-4 w-48 animate-pulse rounded-pill bg-blush" />
        <div className="h-12 w-4/5 animate-pulse rounded-2xl bg-blush" />
        <div className="h-5 w-2/3 animate-pulse rounded-pill bg-blush-soft" />
        <div className="mt-4 h-[52px] animate-pulse rounded-pill bg-blush" />
      </div>
    </main>
  );
}
