import type { Metadata } from "next";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import { Poppins } from "next/font/google";
import { CartDrawer } from "@/components/cart-drawer";
import { CatalogProvider } from "@/components/catalog-provider";
import { FloatingButtons } from "@/components/floating-buttons";
import { PromoBar } from "@/components/promo-bar";
import { PromoLink } from "@/components/promo-link";
import { SiteFooter } from "@/components/site-footer";
import { SiteChrome } from "@/components/site-chrome";
import { SiteHeader } from "@/components/site-header";
import { Toast } from "@/components/toast";
import { getCatalog } from "@/lib/catalog";
import { siteOrigin } from "@/lib/site-url";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
});

const description = "Zero sugar, vegan gummies and marine collagen (contains fish) for beauty, immunity, sleep and digestion, delivered across Singapore.";
const shareImage = { url: "/images/banners/range-lineup.jpg", width: 1600, height: 900, alt: "The BioMe Wellness range" };

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: { default: "BioMe Wellness · Better Bio. Better Me.", template: "%s · BioMe Wellness" },
  description,
  applicationName: "BioMe Wellness",
  keywords: ["BioMe", "supplements Singapore", "vegan gummies", "zero sugar gummies", "marine collagen", "magnesium gummies", "biotin gummies", "vitamin C gummies"],
  openGraph: { type: "website", siteName: "BioMe Wellness", locale: "en_SG", url: "/", title: "BioMe Wellness · Better Bio. Better Me.", description, images: [shareImage] },
  twitter: { card: "summary_large_image", title: "BioMe Wellness · Better Bio. Better Me.", description, images: [shareImage] },
  formatDetection: { telephone: false },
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
          <Suspense fallback={null}>
            <CartDrawer />
          </Suspense>
          <Suspense fallback={null}>
            <PromoLink />
          </Suspense>
          <Toast />
        </CatalogProvider>
        <Analytics />
      </body>
    </html>
  );
}
