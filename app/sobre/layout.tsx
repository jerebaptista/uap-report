import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sobre | UAP Report",
  description:
    "Conheça a proposta do UAP Report: documentação de casos ufológicos brasileiros, objetivos e como colaborar.",
};

export default function SobreLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
