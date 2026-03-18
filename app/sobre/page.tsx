import Link from "next/link";
import { Mail, Instagram } from "lucide-react";
import { Footer } from "@/components/layout/Footer";

const EMAIL = "contato.uapreport@gmail.com";
const INSTAGRAM_URL = "https://www.instagram.com/uap.report/";

export default function SobrePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <div className="mx-auto px-4 py-8 sm:px-6 flex-1 w-full">
      <div className="max-w-2xl mx-auto space-y-10">
        <header className="space-y-4">
          <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Sobre o UAP Report
          </h1>
          <p className="text-muted-foreground leading-relaxed text-lg">
            Uma plataforma dedicada a catalogar, organizar e divulgar casos ufológicos
            documentados no Brasil com rigor, transparência e acesso aberto.
          </p>
        </header>

        <div className="space-y-8 text-muted-foreground leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Nossa proposta</h2>
            <p>
              O UAP Report nasce da necessidade de um espaço que una{" "}
              <strong className="text-foreground font-medium">mapa</strong>,{" "}
              <strong className="text-foreground font-medium">relatos estruturados</strong>,{" "}
              <strong className="text-foreground font-medium">fontes</strong> e{" "}
              <strong className="text-foreground font-medium">dados agregados</strong> sobre fenômenos
              relatados no país. Queremos que pesquisadores, curiosos e testemunhas encontrem
              informação confiável, comparável e bem referenciada sem sensacionalismo.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Por que isso importa</h2>
            <p>
              Relatos ufológicos costumam ficar espalhados em livros, fóruns, podcasts e arquivos
              difíceis de cruzar. Documentar cada caso com local, tempo, descrição do fenômeno e
              referências ajuda a preservar a memória coletiva, estimula o debate informado e
              evita que histórias relevantes se percam com o tempo.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Nosso objetivo</h2>
            <p>
              Construir um <strong className="text-foreground font-medium">banco de dados público</strong>{" "}
              de casos brasileiros, com padrões claros de catalogação, estatísticas úteis e páginas
              de caso que honrem as fontes originais. O foco é qualidade da documentação, não
              “provar” ou “desmentir” deixamos a interpretação para quem estuda o tema.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">O que estamos fazendo agora</h2>
            <p>
              Estamos em <strong className="text-foreground font-medium">construção ativa</strong>:
              publicando casos piloto, refinando o modelo de dados (objeto, seres, testemunhas,
              etc.), mapa interativo e página de estatísticas. Também
              recebemos contribuições pela página{" "}
              <Link href="/apoie" className="text-primary underline underline-offset-2 hover:no-underline">
                Apoie
              </Link>
              , onde você pode enviar relatos e materiais para análise.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">O que pretendemos no futuro</h2>
            <ul className="list-disc list-inside space-y-2 pl-1">
              <li>Ampliar o número de casos documentados e revisados;</li>
              <li>Melhorar filtros, busca e visualizações;</li>
              <li>Fortalecer vínculos com pesquisadores, arquivos e veículos que cobrem ufologia no Brasil;</li>
              <li>Manter o projeto sustentável e aberto à comunidade.</li>
            </ul>
          </section>

          <section className="space-y-3 rounded-xl border border-border bg-muted/30 p-5">
            <h2 className="text-lg font-semibold text-foreground">Do que estamos precisando</h2>
            <p>
              Buscamos <strong className="text-foreground font-medium">revisores de caso</strong>:
              pessoas com interesse em ufologia, boa leitura crítica e disposição para conferir
              fatos, datas, localizações e referências antes da publicação. Se você gosta de
              pesquisa, organização de informação e quer colaborar de forma séria, fale conosco.
            </p>
          </section>

          <section className="space-y-4 pt-2">
            <h2 className="text-lg font-semibold text-foreground">Entre em contato</h2>
            <p>
              Para qualquer assunto, como{" "}
              <strong className="text-foreground font-medium">enviar casos</strong>,{" "}
              <strong className="text-foreground font-medium">sugerir ajustes</strong>,{" "}
              <strong className="text-foreground font-medium">indicar referências</strong>,{" "}
              <strong className="text-foreground font-medium">parcerias</strong> ou se candidatar
              como revisor, entre em contato pelo nosso e-mail ou Instagram:
            </p>
            <ul className="space-y-3 text-foreground">
              <li className="flex items-start gap-3">
                <Mail className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" aria-hidden />
                <a
                  href={`mailto:${EMAIL}`}
                  className="text-primary no-underline hover:underline hover:underline-offset-2"
                >
                  {EMAIL}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Instagram className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" aria-hidden />
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  @uap.report
                </a>
              </li>
            </ul>
          </section>

          <p
            className="pt-10 text-center text-base font-medium tracking-tight text-foreground border-t border-border mt-8"
            aria-label="Slogan do UAP Report"
          >
            UAP Report <span className="text-muted-foreground">·</span> Documentando o inexplicável.
          </p>
        </div>
      </div>
      </div>
      <Footer />
    </div>
  );
}
