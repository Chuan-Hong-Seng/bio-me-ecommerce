import type { Metadata } from "next";
import { Suspense } from "react";
import { Poppins } from "next/font/google";
import { CatalogProvider } from "@/components/catalog-provider";
import { FloatingButtons } from "@/components/floating-buttons";
import { PromoBar } from "@/components/promo-bar";
import { SiteFooter } from "@/components/site-footer";
import { SiteChrome } from "@/components/site-chrome";
import { SiteHeader } from "@/components/site-header";
import { Toast } from "@/components/toast";
import { getCatalog } from "@/lib/catalog";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: { default: "BioMe Wellness · Better Bio. Better Me.", template: "%s · BioMe Wellness" },
  description: "Zero sugar, vegan gummies and marine collagen for beauty, immunity, sleep and digestion.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const catalog = await getCatalog();
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <CatalogProvider catalog={catalog}>
          <SiteChrome>
            <PromoBar />
            <SiteHeader />
          </SiteChrome>
          {children}
          <SiteChrome>
            <SiteFooter />
            {/* Reads the URL, so it needs its own Suspense boundary on dynamic routes. */}
            <Suspense fallback={null}>
              <FloatingButtons />
            </Suspense>
          </SiteChrome>
          <Toast />
        </CatalogProvider>
      </body>
    </html>
  );
}
