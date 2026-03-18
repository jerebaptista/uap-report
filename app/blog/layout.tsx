import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blog | UAP Report",
  description:
    "Panorama diário de notícias sobre fenômenos aéreos não identificados e ufologia, com contexto e fontes.",
  openGraph: {
    title: "Blog | UAP Report",
    description: "Notícias e análises sobre UAP/UFO com base em veículos de imprensa.",
    url: "/blog",
  },
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
