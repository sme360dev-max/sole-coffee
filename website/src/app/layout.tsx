import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./shell.css";
import "./handwriting.css";
import { business, hasDemoContent, opening, pageTitle, siteUrl } from "@/lib/content";
import { cmsImage } from "@/lib/cms";
import { CartDrawer } from "@/components/CartDrawer";
import { CartButton } from "@/components/CartButton";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { Translator } from "@/components/Translator";
import { LiveSync } from "@/components/LiveSync";

// Subset locally to Latin + Ś (scripts/build-fonts.mjs), so the name never falls back to another face.
const cormorant = localFont({
  variable: "--font-cormorant",
  display: "swap",
  src: [
    { path: "./fonts/cormorant-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/cormorant-600-italic.woff2", weight: "600", style: "italic" },
  ],
  fallback: ["Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});
// the lighter cut, for long passages (the story): not needed for the first paint
const cormorantText = localFont({
  variable: "--font-cormorant-text",
  display: "swap",
  preload: false,
  src: [{ path: "./fonts/cormorant-500.woff2", weight: "500", style: "normal" }],
  fallback: ["Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});
const jost = localFont({
  variable: "--font-jost",
  display: "swap",
  src: [{ path: "./fonts/jost-400.woff2", weight: "400", style: "normal" }],
  fallback: ["Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
// the medium cut (small caps, buttons) follows straight after: not preloaded
const jostMedium = localFont({
  variable: "--font-jost-medium",
  display: "swap",
  preload: false,
  src: [{ path: "./fonts/jost-500.woff2", weight: "500", style: "normal" }],
  fallback: ["Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

// the clip's condensed display type, and the barista's marker for names on cups
const oswald = localFont({
  variable: "--font-oswald",
  display: "swap",
  src: [
    { path: "./fonts/oswald-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/oswald-700.woff2", weight: "700", style: "normal" },
  ],
  fallback: ["Arial Narrow", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
const marker = localFont({
  variable: "--font-marker",
  display: "swap",
  preload: false,
  src: [{ path: "./fonts/marker-400.woff2", weight: "400", style: "normal" }],
  fallback: ["Comic Sans MS", "cursive"],
});

// the small italic line above the headlines (homepage, menu)
const instrument = localFont({
  variable: "--font-instrument",
  display: "swap",
  preload: false,
  src: [{ path: "./fonts/instrument-serif-italic.woff2", weight: "400", style: "italic" }],
  fallback: ["Georgia", "serif"],
});

/** the picture for shared links: the café's own (the admin), else the gold lockup */
const shareImage = cmsImage("og");
const og = shareImage
  ? { url: `${shareImage.file}-${shareImage.width}.jpg`, width: shareImage.width, height: shareImage.height, alt: shareImage.alt || business.fullName }
  : { url: "/og.jpg", width: 1200, height: 630, alt: `${business.fullName}: the gold lockup on burgundy` };
const description = `${business.tagline} ${business.offer.join(", ")} in ${business.suburb.value}.`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: pageTitle, template: `%s · ${business.fullName}` },
  description,
  applicationName: business.fullName,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_AU",
    siteName: business.fullName,
    title: pageTitle,
    description,
    url: "/",
    images: [og],
  },
  twitter: { card: "summary_large_image", title: pageTitle, description, images: [og.url] },
  // no tel: links while the phone number is a placeholder
  formatDetection: { telephone: !business.phone.demo, address: false },
  // a client demo with placeholder content: keep it out of search engines
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#5b1220",
  width: "device-width",
  initialScale: 1,
};

// Structured data only once every placeholder is gone (it would publish sample details otherwise).
const jsonLd = hasDemoContent
  ? null
  : {
      "@context": "https://schema.org",
      "@type": "CafeOrCoffeeShop",
      name: business.fullName,
      description,
      url: siteUrl,
      image: `${siteUrl}${og.url}`,
      telephone: business.phone.value,
      address: business.address.value,
      sameAs: [business.instagramUrl],
      hasMenu: `${siteUrl}/menu/`,
      acceptsReservations: true,
    };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-AU" className={`${cormorant.variable} ${cormorantText.variable} ${jost.variable} ${jostMedium.variable} ${oswald.variable} ${marker.variable} ${instrument.variable}`} suppressHydrationWarning>
      <body>
        <div id="top" />
        <Nav />
        {children}
        <Footer />
        <Translator />
        <LiveSync />
        {opening.shop && <CartButton floating />}
        {opening.shop && <CartDrawer />}
        {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      </body>
    </html>
  );
}
