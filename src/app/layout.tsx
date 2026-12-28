import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { CartDrawer, CartProvider } from "@/components/Cart";
import { ConceptBadge } from "@/components/ConceptBadge";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { SmoothScroll } from "@/components/three/SmoothScroll";
import { site } from "@/lib/site";
import "./globals.css";

const serif = localFont({
  src: [
    { path: "../fonts/Fraunces-Variable.woff2", style: "normal" },
    { path: "../fonts/Fraunces-Italic-Variable.woff2", style: "italic" },
  ],
  variable: "--font-serif",
  display: "swap",
});
const sans = localFont({ src: "../fonts/Inter-Variable.woff2", variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s · ${site.name}` },
  description: site.description,
  openGraph: { title: site.title, description: site.description, siteName: site.name, locale: "en_LK", type: "website" },
  twitter: { card: "summary_large_image" },
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#f7f1e6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <CartProvider>
          <SmoothScroll />
          <Nav />
          <main id="main">{children}</main>
          <Footer />
          <CartDrawer />
          <ConceptBadge />
        </CartProvider>
      </body>
    </html>
  );
}
