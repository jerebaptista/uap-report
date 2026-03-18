"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Sun, Moon, Search, Menu, MapPin, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

/** Abaixo de lg (1024px): hamburger + busca; navegação desktop escondida e dentro do sheet. */
const MAP_HEADER_MOBILE_BREAKPOINT = 1024;

const NAV_ITEMS = [
  { href: "/", label: "Mapa" },
  { href: "/casos", label: "Casos" },
  { href: "/estatisticas", label: "Estatísticas" },
  { href: "/blog", label: "Blog" },
  { href: "/apoie", label: "Apoie" },
  { href: "/sobre", label: "Sobre" },
] as const;

export type MapHeaderSearchProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (query: string) => void;
  suggestions: { slug: string; title: string }[];
  onSelectSuggestion: (slug: string, title: string) => void;
  /** Chamado ao focar/desfocar o input para o pai controlar a visibilidade das sugestões. */
  onSuggestionsOpenChange?: (open: boolean) => void;
  /** Chamado ao clicar no X (limpar): o pai deve limpar valor, resultados, caso selecionado, etc. */
  onClear?: () => void;
};

type MapHeaderProps = {
  /** Quando passado, a busca fica controlada (não navega para /casos). */
  searchProps?: MapHeaderSearchProps;
  /** Conteúdo abaixo da barra de busca (sugestões, resultados, caso) — tudo dentro do mesmo componente. */
  searchContent?: React.ReactNode;
  /** Exibe a área de conteúdo abaixo da barra (sugestões / resultados / detalhe do caso). */
  showSearchContent?: boolean;
};

export function MapHeader({ searchProps, searchContent, showSearchContent }: MapHeaderProps = {}) {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const isMobile = useIsMobile(MAP_HEADER_MOBILE_BREAKPOINT);
  const isDark = resolvedTheme === "dark";

  useEffect(() => setMounted(true), []);

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const q = (form.elements.namedItem("q") as HTMLInputElement)?.value?.trim();
    if (searchProps) {
      searchProps.onSubmit(q ?? "");
      searchProps.onSuggestionsOpenChange?.(false);
    } else {
      if (q) router.push(`/casos?q=${encodeURIComponent(q)}`);
      else router.push("/casos");
    }
  }

  const navLinks = (
    <>
      {NAV_ITEMS.map(({ href, label }) => {
        const isActive =
          href === "/"
            ? pathname === "/"
            : pathname === href || pathname.startsWith(href + "/");
        return (
          <Button
            key={label}
            asChild
            variant="ghost"
            size="sm"
            className={cn(
              "h-full px-4 text-sm font-medium transition-colors focus-visible:ring-0",
            )}
          >
            <Link href={href} aria-current={isActive ? "page" : undefined}>
              {label}
            </Link>
          </Button>
        );
      })}
    </>
  );

  return (
    <TooltipProvider delayDuration={300}>
      <header
        className="absolute top-2 left-2 right-2 z-10 pointer-events-none"
        aria-label="Barra do mapa"
        data-map-header
      >
        <div className="grid grid-cols-3 items-start gap-2 lg:gap-4 w-full">
          {/* Esquerda: componente de busca unificado (barra + conteúdo abaixo no mesmo bloco) */}
          <div className="flex flex-col min-w-0 col-span-3 lg:col-span-1 w-full lg:max-w-md pointer-events-auto">
            <div
              className={cn(
                "flex items-center bg-background/80 backdrop-blur min-w-0 w-full border border-border/50 p-1.5",
                showSearchContent && searchContent
                  ? "rounded-t-2xl border-b-0"
                  : "rounded-2xl"
              )}
            >
              {isMobile && (
              <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 shrink-0 rounded-xl focus-visible:ring-0"
                    aria-label="Abrir menu"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[280px] sm:w-[320px] flex flex-col">
                  <SheetHeader className="text-left">
                    <SheetTitle className="flex items-center gap-2">
                      <span aria-hidden>🛸</span>
                      UAP Report
                    </SheetTitle>
                  </SheetHeader>
                  <nav className="flex flex-col gap-1 mt-6" aria-label="Menu principal">
                    {NAV_ITEMS.map(({ href, label }) => {
                      const isActive =
                        href === "/"
                          ? pathname === "/"
                          : pathname === href || pathname.startsWith(href + "/");
                      return (
                        <Link
                          key={label}
                          href={href}
                          onClick={() => setSheetOpen(false)}
                          className={cn(
                            "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                            isActive
                              ? "bg-primary/10 text-primary"
                              : "hover:bg-muted",
                          )}
                          aria-current={isActive ? "page" : undefined}
                        >
                          {label}
                        </Link>
                      );
                    })}
                    <div className="my-2 border-t border-border" />
                    <button
                      type="button"
                      onClick={() => setTheme(isDark ? "light" : "dark")}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors hover:bg-muted focus:outline-none focus-visible:ring-0"
                      aria-label={mounted && isDark ? "Usar tema claro" : "Usar tema escuro"}
                    >
                      <span>Tema</span>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" aria-hidden>
                        {!mounted ? (
                          <span className="h-4 w-4" />
                        ) : isDark ? (
                          <Moon className="h-4 w-4" />
                        ) : (
                          <Sun className="h-4 w-4" />
                        )}
                      </span>
                    </button>
                  </nav>
                </SheetContent>
              </Sheet>
            )}
            <div ref={searchContainerRef} className="flex-1 flex flex-col min-w-0">
              <form onSubmit={handleSearch} className="flex items-center min-w-0 gap-1.5 rounded-xl">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href="/"
                      className="shrink-0 text-2xl leading-none hover:opacity-80 focus:outline-none focus-visible:ring-0 rounded-lg pl-2"
                      aria-label="UAP Report — página principal"
                    >
                      🛸
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>UAP Report</TooltipContent>
                </Tooltip>
                <Input
                  name="q"
                  type="search"
                  placeholder="Pesquisar no UAP Report"
                  value={searchProps?.value ?? undefined}
                  onChange={searchProps ? (e) => searchProps.onChange(e.target.value) : undefined}
                  onFocus={searchProps ? () => searchProps.onSuggestionsOpenChange?.(true) : undefined}
                  onBlur={searchProps ? () => setTimeout(() => searchProps.onSuggestionsOpenChange?.(false), 150) : undefined}
                  autoComplete="off"
                  className="h-10 flex-1 min-w-0 bg-transparent border-0 shadow-none rounded-xl focus-visible:ring-0 focus-visible:ring-offset-0 px-2 py-0 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                  aria-label="Pesquisar no UAP Report"
                  aria-autocomplete="list"
                  aria-expanded={!!(searchProps && showSearchContent)}
                />
                {searchProps && (searchProps.value?.trim() ?? "").length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 shrink-0 rounded-xl text-foreground hover:text-foreground focus-visible:ring-0"
                    aria-label="Limpar busca"
                    onClick={() => {
                      searchProps.onChange("");
                      searchProps.onClear?.();
                    }}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                )}
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 shrink-0 rounded-xl text-foreground hover:text-foreground focus-visible:ring-0"
                  aria-label="Pesquisar"
                >
                  <Search className="h-5 w-5" />
                </Button>
              </form>
            </div>
            </div>
            {showSearchContent && searchContent && (
              <div className="rounded-b-2xl border border-t-0 border-border/50 bg-background/95 backdrop-blur shadow-lg min-h-0 max-h-[min(90vh] overflow-y-auto overscroll-contain">
                {searchContent}
              </div>
            )}
          </div>

          {/* Centro: vazio a partir de lg (3 colunas); abaixo de lg não ocupa linha */}
          <div className="min-w-0 hidden lg:block" />

          {/* Direita: desktop = ButtonGroup + Toggle; mobile = vazio (tudo no sheet) */}
          {!isMobile && (
            <div className="flex items-center justify-end gap-2 min-w-0 pointer-events-auto">
              <ButtonGroup className="h-12 gap-0 rounded-2xl border bg-background/80 p-0.5 backdrop-blur [&>*]:rounded-xl [&>*]:border-0">
                {navLinks}
              </ButtonGroup>
              <Toggle
                size="sm"
                className="h-12 w-12 shrink-0 rounded-2xl border bg-background/80 backdrop-blur focus-visible:ring-0 focus-visible:ring-offset-0"
                pressed={mounted ? isDark : false}
                onPressedChange={(pressed) => setTheme(pressed ? "dark" : "light")}
                onClick={() => setTheme(isDark ? "light" : "dark")}
                aria-label={mounted && isDark ? "Tema escuro" : "Tema claro"}
                title={mounted && isDark ? "Tema escuro" : "Tema claro"}
              >
                {!mounted ? (
                  <span className="h-5 w-5" aria-hidden />
                ) : isDark ? (
                  <Moon className="h-5 w-5" aria-hidden />
                ) : (
                  <Sun className="h-5 w-5" aria-hidden />
                )}
              </Toggle>
            </div>
          )}
        </div>
      </header>
    </TooltipProvider>
  );
}
