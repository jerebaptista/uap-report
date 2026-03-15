"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChartAreaWithSkeleton } from "@/components/stats/ChartAreaWithSkeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsDonutChart } from "@/components/stats/StatsDonutChart";
import type { StatsByHynek } from "@/lib/stats";
import { HYNEK_SCALE_ITEMS } from "@/types/hynek-scale";
import { t } from "@/lib/i18n";

const WIKI_HYNEK = "https://pt.wikipedia.org/wiki/J._Allen_Hynek";

const SECTION_INICIAIS = ["NL", "DD", "RV"];
const SECTION_ENCONTROS_MAIN = ["CE_I", "CE_II", "CE_III"];
const SECTION_ENCONTROS_CLASSES = ["CE_III_A", "CE_III_B", "CE_III_C", "CE_III_D", "CE_III_E", "CE_III_F"];
const SECTION_EXTENSOES = ["CE_IV", "CE_V"];

const itemsByLevel = Object.fromEntries(HYNEK_SCALE_ITEMS.map((i) => [i.level, i]));
const iniciais = SECTION_INICIAIS.map((l) => itemsByLevel[l]).filter(Boolean);
const encontrosMain = SECTION_ENCONTROS_MAIN.map((l) => itemsByLevel[l]).filter(Boolean);
const encontrosClasses = SECTION_ENCONTROS_CLASSES.map((l) => itemsByLevel[l]).filter(Boolean);
const extensoes = SECTION_EXTENSOES.map((l) => itemsByLevel[l]).filter(Boolean);

export function HynekCardWithDialog({ data }: { data: StatsByHynek[] }) {
  return (
    <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
      <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
        <p className="text-sm font-medium text-foreground">{t("ui.stats.hynekScale")}</p>
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Sobre
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>Escala Hynek</DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto pr-2 space-y-4 text-sm text-foreground">
              <p>
                A Escala Hynek é um sistema de classificação criado pelo astrônomo e pesquisador
                {" "}
                <a
                  href={WIKI_HYNEK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary hover:opacity-90"
                >
                  J. Allen Hynek
                </a>{" "}
                para organizar relatos de objetos voadores não identificados de acordo com o grau
                de proximidade e interação com as testemunhas. A escala ajuda pesquisadores a
                avaliar o tipo de evidência presente em cada caso.
              </p>

              <section>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  Classificações iniciais (avistamentos à distância)
                </h3>
                <ul className="space-y-2 list-disc pl-5">
                  {iniciais.map((item) => (
                    <li key={item.level}>
                      <strong>{item.title}</strong> — {item.description}
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h3 className="text-lg font-semibold text-foreground mb-2">Encontros imediatos</h3>
                <ul className="space-y-2 list-disc pl-5">
                  {encontrosMain.map((item) => (
                    <li key={item.level}>
                      <strong>{item.title}</strong> — {item.description}
                      {item.level === "CE_III" && encontrosClasses.length > 0 && (
                        <ul className="mt-2 space-y-1 list-disc pl-5">
                          {encontrosClasses.map((c) => (
                            <li key={c.level}>
                              <strong>{c.label.replace("CE-III ", "")}</strong> — {c.classDescription?.replace(/^Classe [A-F]:\s*/, "") ?? c.description}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  Extensões posteriores da escala
                </h3>
                <ul className="space-y-2 list-disc pl-5">
                  {extensoes.map((item) => (
                    <li key={item.level}>
                      <strong>{item.title}</strong> — {item.description}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
            <DialogFooter className="mt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Fechar
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="flex-1 min-h-[280px]">
        <ChartAreaWithSkeleton fallback={<Skeleton className="w-full min-h-[280px] rounded-lg" />}>
          <StatsDonutChart data={data} />
        </ChartAreaWithSkeleton>
      </div>
    </div>
  );
}
