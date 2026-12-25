import type { Metadata } from "next";
import { Figtree, Geist_Mono } from "next/font/google";

import "./globals.css";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/i18n/provider";
import { getRequestDictionary } from "@/i18n/server";
import { toOpenGraphLocale } from "@/lib/page-metadata";
import { getSiteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-sans" });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dictionary } = await getRequestDictionary();
  return {
    metadataBase: getSiteUrl(),
    applicationName: dictionary.site.name,
    title: {
      default: dictionary.site.name,
      template: `%s | ${dictionary.site.name}`,
    },
    description: dictionary.site.description,
    openGraph: {
      type: "website",
      siteName: dictionary.site.name,
      locale: toOpenGraphLocale(locale),
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, dictionary } = await getRequestDictionary();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={cn("h-full antialiased", figtree.variable, geistMono.variable)}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <I18nProvider locale={locale} dictionary={dictionary}>
            <TooltipProvider>
              <SiteHeader />
              <main className="flex flex-1 flex-col">{children}</main>
              <SiteFooter />
            </TooltipProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
