import type { Metadata } from "next";
import "./globals.css";
import { VercelAnalytics } from "@/components/analytics/VercelAnalytics";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { ConditionalHeader } from "@/components/layout/ConditionalHeader";
import { MapThemeSync } from "@/components/map/MapThemeSync";
import { getMetadataBase } from "@/lib/site-url";
import { getRootJsonLdGraph } from "@/lib/seo-jsonld";

const siteTitle = "UAP Report | Banco de Dados da Ufologia";
const siteDescription =
  "Plataforma de casos ufológicos brasileiros. Mapa, relatos, fontes e score de confiabilidade.";

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: siteTitle,
  description: siteDescription,
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "UAP Report",
    title: siteTitle,
    description: siteDescription,
    url: "/",
  },
  twitter: {
    card: "summary",
    title: siteTitle,
    description: siteDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var k = 'uap-theme';
                  var raw = localStorage.getItem(k);
                  var v = (raw === 'dark' || raw === 'light' || raw === 'system') ? raw : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
                  if (v === 'dark') document.documentElement.classList.add('dark');
                  else document.documentElement.classList.remove('dark');
                } catch (e) {}
              })();
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getRootJsonLdGraph()),
          }}
        />
      </head>
      <body className="antialiased min-h-screen flex flex-col">
        <ThemeProvider>
          <MapThemeSync />
          <ConditionalHeader />
          <main className="flex-1">{children}</main>
        </ThemeProvider>
        <VercelAnalytics />
      </body>
    </html>
  );
}
