import { Button } from "@/components/ui/button";
import Link from "next/link";

const EMAIL = "contato.uapreport@gmail.com";

/** Atualize ao revisar o texto desta política. */
const PRIVACY_POLICY_VERSION = "1.0";
const PRIVACY_POLICY_DATE = "17 de março de 2026";

export default function PoliticaPrivacidadePage() {
  return (
    <div className="mx-auto px-4 py-8 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-8 text-muted-foreground leading-relaxed">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Política de privacidade
          </h1>
          <p className="text-sm text-muted-foreground">
            UAP Report · Documentando o inexplicável.
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            Versão {PRIVACY_POLICY_VERSION} · Última atualização: {PRIVACY_POLICY_DATE}
          </p>
        </header>

        <p>
          Esta página descreve, de forma clara, como o site{" "}
          <strong className="text-foreground font-medium">UAP Report</strong> se relaciona com seus
          dados ao navegar e ao entrar em contato conosco. Alinhamo-nos ao espírito do projeto:{" "}
          <Link href="/sobre" className="text-primary">
            transparência e foco na documentação de casos
          </Link>
          , sem coleta desnecessária de informações pessoais.
        </p>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Dados que não pedimos</h2>
          <p>
            <strong className="text-foreground font-medium">Não exigimos cadastro</strong> para usar o
            site. Não solicitamos nome, e-mail, telefone ou documentos apenas para visualizar mapa,
            casos, estatísticas ou páginas informativas. Você navega sem criar conta ou preencher
            formulários obrigatórios de identificação.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Quando você nos envia dados</h2>
          <p>
            Se decidir <strong className="text-foreground font-medium">enviar um e-mail</strong>,{" "}
            mensagem pelo <Link href="/apoie" className="text-primary">Apoie</Link> ou{" "}
            <strong className="text-foreground font-medium">redes sociais</strong>, as informações
            ficam no canal que você escolheu (provedor de e-mail, Instagram, etc.). Tratamos esses
            contatos apenas para responder, analisar contribuições e melhorar o acervo, conforme o
            propósito do projeto. Não vendemos nem compartilhamos esses dados com terceiros para
            marketing.
          </p>
        </section>

        <section className="space-y-3 rounded-xl border border-border bg-muted/30 p-5">
          <h2 className="text-lg font-semibold text-foreground">Cookies e banner de aceite</h2>
          <p>
            <strong className="text-foreground font-medium">
              Não utilizamos banner de aceite de cookies
            </strong>{" "}
            para publicidade, perfilagem ou analytics de terceiros. O site não emprega, neste
            momento, cookies de rastreamento desse tipo nem ferramentas equivalentes que exijam
            consentimento explícito nesse formato.
          </p>
          <p>
            Para <strong className="text-foreground font-medium">lembrar preferências</strong> (por
            exemplo, tema claro ou escuro), o navegador pode usar{" "}
            <strong className="text-foreground font-medium">armazenamento local</strong>{" "}
            (<em>localStorage</em>) — é uma configuração técnica da interface, não um perfil
            comercial. Você pode apagar dados do site nas configurações do navegador.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Serviços de terceiros</h2>
          <p>
            Algumas páginas carregam recursos externos necessários ao funcionamento por exemplo,{" "}
            <strong className="text-foreground font-medium">mapas</strong> (Mapbox) ou{" "}
            <strong className="text-foreground font-medium">vídeos incorporados</strong> (YouTube)
            em páginas de caso. Esses provedores podem aplicar suas próprias políticas e processar
            dados técnicos de acesso. Recomendamos consultar a documentação de privacidade de cada
            serviço se quiser detalhes.
          </p>
          <p>
            A <strong className="text-foreground font-medium">hospedagem</strong> do site (por
            exemplo, na nuvem) pode registrar dados técnicos de requisição, comuns a qualquer site na
            internet, para segurança e operação.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Alterações</h2>
          <p>
            Podemos atualizar esta política quando o site evoluir (novos recursos, integrações ou
            exigências legais). A data da última revisão pode ser indicada no topo desta página, próximo ao título.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Dúvidas</h2>
          <p>
            Para questões sobre privacidade, entre em contato:{" "}
            <a
              href={`mailto:${EMAIL}`}
              className="text-primary no-underline hover:underline hover:underline-offset-2 break-all"
            >
              {EMAIL}
            </a>
            .
          </p>
        </section>

        <p className="pt-4 text-sm">
          <Button asChild variant="secondary">
            <Link href="/">Voltar ao início</Link>
          </Button>
        </p>
      </div>
    </div>
  );
}
