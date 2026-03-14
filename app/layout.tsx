import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { Header } from "@/components/layout/Header";
import { MapThemeSync } from "@/components/map/MapThemeSync";

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur h-14">
      <div className="container mx-auto flex h-14 items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-foreground">
          <span aria-hidden>🛸</span>
          <span>UAP Report</span>
        </Link>
        <div className="flex-1 max-w-md mx-4 h-9 rounded-md border bg-muted/50 animate-pulse" />
        <nav className="flex items-center gap-2">
          <Link href="/mapa" className="text-sm font-medium text-foreground/90">Mapa</Link>
          <Link href="/casos" className="text-sm font-medium text-foreground/90">Estatísticas</Link>
          <Link href="/blog" className="text-sm font-medium text-foreground/90">Blog</Link>
          <div className="h-9 w-9 rounded-md border bg-muted/50 animate-pulse" />
        </nav>
      </div>
    </header>
  );
}

export const metadata: Metadata = {
  title: "UAP Report — Banco de Dados da Ufologia",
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
          <Suspense fallback={<HeaderFallback />}>
            <Header />
          </Suspense>
          <main className="flex-1">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
