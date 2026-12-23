import { Metadata } from "next";
import { Fraunces, Karla } from "next/font/google";
import "./globals.css";
import "@/design/fv-tokens.css";
import "@/features/interactive-resources/v2/resource.css";
import "@/features/interactive-resources/v2/compact.css";
import Providers from "./providers";
import { getPublicSiteOrigin } from "@/lib/public-site-url";
const siteOrigin = getPublicSiteOrigin();
import { PublicContactProvider } from "@/features/public-site/components/PublicContactProvider";
import { getPublicContact } from "@/features/public-site/infrastructure/publicContact.server";

/**
 * As duas famílias do Design System v1 (seção 3.2).
 *
 * Fraunces é serifa humanista variável: o eixo `opsz` acerta o contraste do
 * desenho para cada tamanho, e `SOFT`/`WONK` permitem que o mesmo tipo se
 * comporte de modo sóbrio no registro Institucional e expressivo no
 * Confluência. Substitui a Cormorant Garamond, que tinha eixo único e um
 * traço fino demais para corpo de título.
 *
 * Karla é grotesca humanista ligeiramente estreita — economiza largura em
 * card sem perder legibilidade em corpo pequeno. Substitui a Lato.
 */
const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
  variable: "--font-serif",
  display: "swap",
});

const karla = Karla({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: "Instituto Figura Viva | Gestalt-Terapia & Formação",
    template: "%s | Instituto Figura Viva",
  },
  description:
    "Um espaço vivo de acolhimento clínico e formação profissional em Gestalt-Terapia. Encontros que transformam e florescem.",
  keywords: [
    "Gestalt-Terapia",
    "Psicologia",
    "Formação Clínica",
    "Instituto Figura Viva",
    "Ouro Preto D'Oeste",
  ],
  authors: [{ name: "Instituto Figura Viva" }],
  creator: "Instituto Figura Viva",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: siteOrigin,
    title: "Instituto Figura Viva | Gestalt-Terapia & Formação Clínica",
    description:
      "Acolhimento clínico e formação profissional em Gestalt-Terapia. Encontros que transformam vidas.",
    siteName: "Instituto Figura Viva",
    // Social card comes from src/app/opengraph-image.tsx (file convention).
  },
  twitter: {
    card: "summary_large_image",
    title: "Instituto Figura Viva",
    description: "Gestalt-Terapia & Formação Clínica em Rondônia.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=figura-viva-2", sizes: "192x192" },
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "512x512", type: "image/png" },
    ],
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Figura Viva",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport = {
  // Sobrescrito em tempo de execução pelo ThemeProvider; estes são os padrões
  // que o navegador usa antes do JS, por preferência do sistema.
  themeColor: "#FDFAF4",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

import { WebVitalsReporter } from "@/components/system/WebVitalsReporter";
import LenisProvider from "@/components/providers/LenisProvider";
import JsonLd from "@/components/system/JsonLd";
import GoogleAnalytics from "@/components/system/GoogleAnalytics";
import CookieConsent from "@/components/system/CookieConsent";
import FloatingControls from "@/components/ui/FloatingControls";
import { SiteContentProvider } from "@/features/public-site/content/SiteContentContext";
import { getSiteContent } from "@/features/public-site/infrastructure/siteContent.server";
import { THEME_INIT_SCRIPT } from "@/lib/theme-init.shared";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [contact, content] = await Promise.all([
    getPublicContact(),
    getSiteContent(),
  ]);
  return (
    <html
      lang="pt-BR"
      className={`${fraunces.variable} ${karla.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased bg-paper text-text overflow-x-hidden">
        <a href="#main-content" className="skip-to-content">
          Pular para o conteúdo principal
        </a>
        <Providers>
          <PublicContactProvider value={contact}>
            <SiteContentProvider value={content}>
              <JsonLd
                data={{
                  "@context": "https://schema.org",
                  "@type": "Organization",
                  name: "Instituto Figura Viva",
                  url: siteOrigin,
                  logo: `${siteOrigin}/icon-512x512.png`,
                  sameAs: ["https://www.instagram.com/institutofiguraviva/"],
                  address: {
                    "@type": "PostalAddress",
                    addressLocality: "Ouro Preto do Oeste",
                    addressRegion: "RO",
                    addressCountry: "BR",
                  },
                }}
              />
              <WebVitalsReporter />
              <GoogleAnalytics />
              <CookieConsent />
              <main
                id="main-content"
                className="flex-1 w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                tabIndex={-1}
              >
                <LenisProvider>{children}</LenisProvider>
              </main>
              <FloatingControls />
            </SiteContentProvider>
          </PublicContactProvider>
        </Providers>
      </body>
    </html>
  );
}
