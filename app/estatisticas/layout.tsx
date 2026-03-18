import type { Metadata } from "next";

const title = "Estatísticas de casos ufológicos | UAP Report";
const description =
  "Gráficos e mapas: casos por ano, estado, cidade, fenômeno, ambiente, escala Hynek, testemunhas e envolvidos — dados agregados do acervo.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/estatisticas",
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
};

export default function EstatisticasLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
