import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { ConditionalHeader } from "@/components/layout/ConditionalHeader";
import { MapThemeSync } from "@/components/map/MapThemeSync";

export const metadata: Metadata = {
  title: "UAP Report | Banco de Dados da Ufologia",
  description:
    "Plataforma de casos ufológicos brasileiros. Mapa, relatos, fontes e score de confiabilidade.",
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
      </head>
      <body className="antialiased min-h-screen flex flex-col">
        <ThemeProvider>
          <MapThemeSync />
          <ConditionalHeader />
          <main className="flex-1">{children}</main>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
