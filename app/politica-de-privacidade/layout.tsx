import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de privacidade | UAP Report",
  description:
    "Como o UAP Report trata dados e privacidade: sem cadastro obrigatório, cookies e armazenamento local.",
};

export default function PoliticaPrivacidadeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
