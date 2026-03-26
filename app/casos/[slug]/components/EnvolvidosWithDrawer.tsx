"use client";

import * as React from "react";
import Link from "next/link";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Item, ItemContent, ItemDescription, ItemHeader, ItemTitle } from "@/components/ui/item";
import { CaseCard } from "@/components/casos/CaseCard";
import type { CaseListItem } from "@/data/casos";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { getInvolvedDeceasedSuffix } from "@/lib/i18n";

function faviconUrl(url: string): string {
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  } catch {
    return "";
  }
}

export interface EnvolvidoDrawerItem {
  slug?: string;
  name: string;
  occupation: string;
  /** When role is victim: whether the victim is deceased. */
  deceased?: boolean;
  imageUrl?: string;
  description?: string;
  fontes?: Array<{ url: string; title: string }>;
  caseSlugs: string[];
  caseItems: CaseListItem[];
}

/** Substitui títulos de casos no texto por links para a página do caso. */
function descriptionWithCaseLinks(
  description: string,
  caseItems: CaseListItem[],
  onNavigate: () => void
): React.ReactNode[] {
  if (!caseItems.length) return [description];
  const sorted = [...caseItems].sort((a, b) => b.title.length - a.title.length);
  const nodes: React.ReactNode[] = [];
  let remaining = description;
  while (remaining.length > 0) {
    let best: { index: number; slug: string; title: string } | null = null;
    for (const c of sorted) {
      const idx = remaining.indexOf(c.title);
      if (idx === -1) continue;
      if (best === null || idx < best.index || (idx === best.index && c.title.length > best.title.length))
        best = { index: idx, slug: c.slug, title: c.title };
    }
    if (best === null) {
      nodes.push(remaining);
      break;
    }
    if (best.index > 0) nodes.push(remaining.slice(0, best.index));
    nodes.push(
      <Link
        key={`${best.slug}-${best.index}`}
        href={`/casos/${best.slug}`}
        onClick={onNavigate}
        className="text-primary hover:underline font-medium"
      >
        {best.title}
      </Link>
    );
    remaining = remaining.slice(best.index + best.title.length);
  }
  return nodes;
}

interface EnvolvidosWithDrawerProps {
  items: EnvolvidoDrawerItem[];
  occupationLabels: Record<string, string>;
  /** Classes do grid (ex.: "grid-cols-5" para 5 colunas). */
  gridClassName?: string;
}

export function EnvolvidosWithDrawer({ items, occupationLabels, gridClassName }: EnvolvidosWithDrawerProps) {
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<EnvolvidoDrawerItem | null>(null);
  const [aboutExpanded, setAboutExpanded] = React.useState(false);

  const handleSelect = (item: EnvolvidoDrawerItem) => {
    setSelected(item);
    setOpen(true);
  };

  const handleOpenChange = (value: boolean) => {
    setOpen(value);
    if (!value) {
      setSelected(null);
      setAboutExpanded(false);
    }
  };

  return (
    <>
      <div className={cn("grid gap-2", gridClassName ?? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4")}>
        {items.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => handleSelect(p)}
            className="text-left rounded-md bg-card p-0 overflow-hidden hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors flex flex-col items-start"
          >
            <Item className="w-full min-w-0 flex-col items-start shadow-none hover:bg-transparent focus-visible:ring-0">
              <ItemHeader className="basis-auto w-full justify-center">
                {p.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    width={96}
                    height={96}
                    className="mx-auto size-24 shrink-0 rounded-md object-cover"
                  />
                ) : (
                  <div
                    className="mx-auto size-24 shrink-0 rounded-md bg-muted flex items-center justify-center text-muted-foreground text-sm font-medium"
                    aria-hidden
                  >
                    {p.name.split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase()}
                  </div>
                )}
              </ItemHeader>
              <ItemContent className="text-center">
                <ItemTitle className="justify-center text-center">{p.name}</ItemTitle>
                <ItemDescription className="capitalize text-center">
                  {occupationLabels[p.occupation] ?? p.occupation}
                  {p.deceased && p.occupation !== "obito" && (
                    <span className="text-muted-foreground font-normal">{getInvolvedDeceasedSuffix()}</span>
                  )}
                </ItemDescription>
              </ItemContent>
            </Item>
          </button>
        ))}
      </div>

      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetContent side="right" className="flex flex-col w-full sm:max-w-md overflow-y-auto text-left">
          {selected && (
            <>
              <SheetHeader className="text-left">
                <div className="flex flex-col items-start gap-4">
                  {selected.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={selected.imageUrl}
                      alt={selected.name}
                      width={128}
                      height={128}
                      className="size-32 rounded-md object-cover shrink-0"
                    />
                  ) : (
                    <div
                      className="size-32 rounded-md bg-muted flex items-center justify-center text-muted-foreground text-xl font-medium shrink-0"
                      aria-hidden
                    >
                      {selected.name.split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase()}
                    </div>
                  )}
                  <SheetTitle className="text-2xl text-left">{selected.name}</SheetTitle>
                </div>
              </SheetHeader>
              {selected.description?.trim() && (
                <div className="mt-2">
                  <p className="text-sm font-medium text-muted-foreground tracking-wide mb-2">Sobre</p>
                  <Collapsible open={aboutExpanded} onOpenChange={setAboutExpanded}>
                    {!aboutExpanded && (
                      <div className="text-sm text-foreground whitespace-pre-wrap">
                        {descriptionWithCaseLinks(
                          (() => {
                            const paras = selected.description!.trim().split(/\n\n+/);
                            const preview = paras[0] ?? selected.description!.trim();
                            return preview;
                          })(),
                          selected.caseItems,
                          () => handleOpenChange(false)
                        )}
                      </div>
                    )}
                    <CollapsibleContent>
                      <div className="text-sm text-foreground whitespace-pre-wrap">
                        {descriptionWithCaseLinks(
                          selected.description!.trim(),
                          selected.caseItems,
                          () => handleOpenChange(false)
                        )}
                      </div>
                      {selected.fontes && selected.fontes.length > 0 && (
                        <>
                          <p className="text-sm font-medium text-muted-foreground tracking-wide mb-2 mt-4">Referências</p>
                          <ul className="space-y-2">
                          {selected.fontes.map((f, i) => (
                            <li key={i}>
                              <a
                                href={f.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-sm text-primary hover:underline "
                              >
                                {faviconUrl(f.url) ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={faviconUrl(f.url)}
                                    alt=""
                                    width={16}
                                    height={16}
                                    className="size-4 shrink-0"
                                  />
                                ) : null}
                                <span className="line-clamp-1">{f.title}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                        </>
                      )}
                    </CollapsibleContent>
                    <CollapsibleTrigger asChild>
                      <button
                        type="button"
                        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mt-2"
                      >
                        {aboutExpanded ? "Ver menos" : "Ver mais"}
                        {aboutExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                      </button>
                    </CollapsibleTrigger>
                  </Collapsible>
                </div>
              )}
              <div className="mt-2 flex-1">
                <p className="text-sm font-medium text-muted-foreground mb-3">Casos associados</p>
                <div className="grid gap-3">
                  {selected.caseItems.map((c) => (
                    <CaseCard
                      key={c.slug}
                      {...c}
                      variant="horizontal"
                      onNavigate={() => handleOpenChange(false)}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
