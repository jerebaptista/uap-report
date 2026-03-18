import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Apoie | UAP Report",
  description:
    "Contribua com relatos ufológicos. Envie casos documentados para análise e documentação no UAP Report.",
};

export default function ApoieLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
