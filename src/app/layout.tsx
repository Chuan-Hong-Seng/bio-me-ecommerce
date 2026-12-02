import type { Metadata } from "next";
import { Outfit, Playfair_Display, Poppins } from "next/font/google";
import { FloatingButtons } from "@/components/floating-buttons";
import { PromoBar } from "@/components/promo-bar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Toast } from "@/components/toast";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  style: ["italic"],
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "BioMe Wellness · Better Bio. Better Me.", template: "%s · BioMe Wellness" },
  description: "Zero sugar, vegan gummies and marine collagen for beauty, immunity, sleep and digestion.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poppins.variable} ${outfit.variable} ${playfair.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <PromoBar />
        <SiteHeader />
        {children}
        <SiteFooter />
        <FloatingButtons />
        <Toast />
      </body>
    </html>
  );
}
