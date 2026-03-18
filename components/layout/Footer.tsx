import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/", label: "Mapa" },
  { href: "/casos", label: "Casos" },
  { href: "/estatisticas", label: "Estatísticas" },
  { href: "/blog", label: "Blog" },
  { href: "/apoie", label: "Apoie" },
  { href: "/sobre", label: "Sobre" },
] as const;

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-muted/30 py-6">
      <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
        <nav
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 mb-4"
          aria-label="Links do site"
        >
          {FOOTER_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="link-text">
              {label}
            </Link>
          ))}
        </nav>
        <p>
          © {year} UAP Report 👽 Direitos reservados.{" "}
          <Link href="/politica-de-privacidade" className="link-text">
            Política de privacidade
          </Link>
        </p>
      </div>
    </footer>
  );
}
