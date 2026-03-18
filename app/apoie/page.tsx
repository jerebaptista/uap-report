"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { ChevronDown, Mail, FolderOpen, Radar, Bot, Binoculars } from "lucide-react";
import { useState } from "react";

const EMAIL = "contato.uapreport@gmail.com";
const MAILTO_SUBJECT = "Nome do Caso";

/** Cabeçalho (ícone + título + chevron) e corpo expansível. */
function AccordionItem({
  open,
  onOpenChange,
  icon: Icon,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <div className="rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/50"
            aria-expanded={open}
          >
            <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0 flex-1 font-medium">{title}</span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`}
              aria-hidden
            />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="border-border px-4 pb-4 pt-1">{children}</div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export default function ApoiePage() {
  const [geraisOpen, setGeraisOpen] = useState(true);
  const [objetoOpen, setObjetoOpen] = useState(false);
  const [seresOpen, setSeresOpen] = useState(false);
  const [testemunhaOpen, setTestemunhaOpen] = useState(false);

  return (
    <div className="flex flex-col min-h-screen">
      <div className="mx-auto px-4 py-8 sm:px-6 flex-1 w-full">
        <div className="max-w-2xl mx-auto space-y-6">
        <header className="space-y-4">
          <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Envie seu relato
          </h1>
          <p className="text-muted-foreground leading-relaxed">
            Se você conhece um caso ufológico, tem registros, fotos ou referências,
            pode contribuir enviando essas informações para análise e documentação.
            Cada relato ajuda a formar um acervo mais completo, organizado e acessível.
          </p>
        </header>

        <section>
          <h3 className="text-base font-semibold text-foreground mb-3">
            Dados para contato
          </h3>

          <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden mb-6">
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="w-[120px] whitespace-nowrap text-muted-foreground font-medium py-3 px-4">
                    E-mail
                  </TableCell>
                  <TableCell className="py-3 px-4">
                    <a
                      href={`mailto:${EMAIL}`}
                      className="text-primary no-underline hover:underline hover:underline-offset-2"
                    >
                      {EMAIL}
                    </a>
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-muted-foreground font-medium py-3 px-4">
                    Assunto
                  </TableCell>
                  <TableCell className="py-3 px-4 font-medium text-foreground">
                    {MAILTO_SUBJECT}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

        <div>
          <h3 className="text-base font-semibold text-foreground mb-3">
            Inclua no envio
          </h3>

          <div className="flex flex-col gap-3">
          <AccordionItem
            open={geraisOpen}
            onOpenChange={setGeraisOpen}
            icon={FolderOpen}
            title="Documentação do caso"
          >
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              <li>
                <strong className="text-foreground">Nome do caso:</strong> nome pelo qual o caso é conhecido
              </li>
              <li>
                <strong className="text-foreground">Data e hora:</strong> informe o mês/ano (dia e horário, se disponíveis)
              </li>
              <li>
                <strong className="text-foreground">Localização:</strong> endereço, cidade/UF e coordenadas (se houver); indique também o tipo de ambiente (urbano, rural, hospital, floresta, etc.)
              </li>
              <li>
                <strong className="text-foreground">Referências:</strong> inclua links de apoio (podcasts, vídeos, sites, blogs, imagens, documentos)
              </li>
            </ul>
          </AccordionItem>

          <AccordionItem
            open={objetoOpen}
            onOpenChange={setObjetoOpen}
            icon={Radar}
            title="Documentação do objeto"
          >
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              <li>
                <strong className="text-foreground">Quantidade:</strong> número de objetos observados
              </li>
              <li>
                <strong className="text-foreground">Formato:</strong> sino, disco, charuto, boomerang, esfera, etc.
              </li>
              <li>
                <strong className="text-foreground">Tamanho:</strong> estimativa (pequeno, médio, grande ou em metros, se possível)
              </li>
              <li>
                <strong className="text-foreground">Material/aparência:</strong> metálico, brilhante, opaco, dourado, etc.
              </li>
              <li>
                <strong className="text-foreground">Detalhes estruturais:</strong> presença de cúpula, luzes, janelas, emissão de som, movimentos incomuns, etc.
              </li>
            </ul>
          </AccordionItem>

          <AccordionItem
            open={seresOpen}
            onOpenChange={setSeresOpen}
            icon={Bot}
            title="Documentação dos seres"
          >
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              <li>
                <strong className="text-foreground">Descrição física / raça:</strong> se possível, classifique ou descreva
              </li>
              <li>
                <strong className="text-foreground">Aparência geral:</strong> andrógena, feminina, masculina, humanóide, etc.
              </li>
              <li>
                <strong className="text-foreground">Altura:</strong> estimativa
              </li>
              <li>
                <strong className="text-foreground">Forma de comunicação:</strong> telepática, verbal (mesmo idioma ou desconhecido), sons, gestos, etc.
              </li>
              <li>
                <strong className="text-foreground">Comportamento:</strong> calmo, observador, defensivo, hostil, interativo, etc.
              </li>
              <li>
                <strong className="text-foreground">Vestuário e itens:</strong> tipo de traje, capacete, calçados, acessórios, instrumentos ou objetos utilizados
              </li>
            </ul>
          </AccordionItem>

          <AccordionItem
            open={testemunhaOpen}
            onOpenChange={setTestemunhaOpen}
            icon={Binoculars}
            title="Documentação da testemunha"
          >
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              <li>
                <strong className="text-foreground">Nome completo</strong>
              </li>
              <li>
                <strong className="text-foreground">Relação com o caso:</strong> testemunha, vítima, abduzido ou óbito
              </li>
              <li>
                <strong className="text-foreground">Sexo</strong>
              </li>
              <li>
                <strong className="text-foreground">Idade ou faixa etária na época</strong>
              </li>
              <li>
                <strong className="text-foreground">Profissão / ocupação</strong>
              </li>
            </ul>
          </AccordionItem>
          </div>

          <p className="pt-6 text-sm text-muted-foreground leading-relaxed">
            Quanto mais detalhado o relato, maior a precisão da documentação.
          </p>

          <div className="pt-4">
            <Button
              size="lg"
              className="w-full sm:w-auto"
              asChild
            >
              <a
                href={`mailto:${EMAIL}?subject=${encodeURIComponent(MAILTO_SUBJECT)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Mail className="h-4 w-4" aria-hidden />
                Enviar email
              </a>
            </Button>
          </div>
        </div>
        </section>
        </div>
      </div>
      <Footer />
    </div>
  );
}
