import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { FloatingButtons } from "@/components/floating-buttons";
import { PromoBar } from "@/components/promo-bar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemePreview, themeBootScript } from "@/components/theme-preview";
import { Toast } from "@/components/toast";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The boot script sets data-theme before paint, so React must not flag the attribute.
    <html lang="en" className={`${poppins.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <PromoBar />
        <SiteHeader />
        {children}
        <SiteFooter />
        <FloatingButtons />
        <Toast />
        {/* Design review only: remove once a colour theme is chosen. */}
        <ThemePreview />
      </body>
    </html>
  );
}
