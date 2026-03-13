import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <div className="text-center space-y-6">
        <h1 className="text-3xl font-bold text-foreground">UAP Report</h1>
        <p className="text-muted-foreground">
          Banco de dados da ufologia — casos catalogados com descrição, local, data, escala Hynek e fontes.
        </p>
        <Button asChild>
          <Link href="/casos">Ver todos os casos</Link>
        </Button>
      </div>
    </main>
  );
}
