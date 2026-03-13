import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export default async function UfologistPage({ params }: Props) {
  const { slug } = await params;
  const ufologist = await prisma.ufologist.findUnique({
    where: { slug },
    include: {
      cases: {
        include: {
          case: {
            select: {
              id: true,
              slug: true,
              title: true,
              year: true,
              locationName: true,
              credibilityScore: true,
            },
          },
        },
      },
    },
  });

  if (!ufologist) notFound();

  const cases = ufologist.cases
    .map((c) => c.case)
    .sort((a, b) => b.year - a.year);

  return (
    <main className="min-h-screen bg-muted/30">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar ao mapa
          </Link>
        </Button>

        <Card>
          <CardHeader className="space-y-3">
            <div className="flex items-center gap-4">
              {ufologist.imageUrl && (
                <img
                  src={ufologist.imageUrl}
                  alt=""
                  className="h-20 w-20 rounded-full object-cover"
                />
              )}
              <div>
                <CardTitle className="text-2xl">{ufologist.name}</CardTitle>
                <Badge variant="secondary">Ufólogo</Badge>
              </div>
            </div>
            {ufologist.bio && (
              <p className="text-muted-foreground leading-relaxed pt-2">
                {ufologist.bio}
              </p>
            )}
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Casos em que participa</CardTitle>
            <p className="text-sm text-muted-foreground">
              Relatos e casos ufológicos em que este ufólogo está envolvido ou citado.
            </p>
          </CardHeader>
          <CardContent className="pt-0">
            {cases.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum caso catalogado ainda.
              </p>
            ) : (
              <ul className="space-y-3">
                {cases.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/casos/${c.slug}`}
                      className="flex flex-wrap items-center gap-2 rounded-lg border p-3 hover:bg-muted/50 transition block"
                    >
                      <span className="font-medium">{c.title}</span>
                      <Badge variant="outline">{c.year}</Badge>
                      {c.locationName && (
                        <span className="text-sm text-muted-foreground">
                          {c.locationName}
                        </span>
                      )}
                      {c.credibilityScore != null && (
                        <Badge className="bg-primary/90">
                          {c.credibilityScore.toFixed(1)}/10
                        </Badge>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const ufologist = await prisma.ufologist.findUnique({
    where: { slug },
    select: { name: true, bio: true },
  });
  if (!ufologist) return { title: "Ufólogo não encontrado" };
  return {
    title: `${ufologist.name} | Ufólogos | UAP Report`,
    description: ufologist.bio ?? `Perfil do ufólogo ${ufologist.name} e casos em que participa.`,
  };
}
