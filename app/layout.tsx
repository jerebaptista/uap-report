import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="pt-BR">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
