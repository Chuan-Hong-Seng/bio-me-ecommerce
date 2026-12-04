/**
 * Store header, footer and floating buttons. Hidden by CSS (see globals.css)
 * on admin pages, which mark themselves with data-admin and have their own chrome.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div data-store-chrome className="contents">
      {children}
    </div>
  );
}
