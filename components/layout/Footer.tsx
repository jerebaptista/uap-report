import Link from "next/link";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-muted/30 py-6">
      <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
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
