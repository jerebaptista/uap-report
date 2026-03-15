"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Sun, Moon, Search } from "lucide-react";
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
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Mapa" },
  { href: "/casos", label: "Casos" },
  { href: "/estatisticas", label: "Estatísticas" },
  { href: "/blog", label: "Blog" },
  { href: "/apoiadores", label: "Apoiadores" },
  { href: "/sobre", label: "Sobre" },
] as const;

export function MapHeader() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const isDark = resolvedTheme === "dark";

  useEffect(() => setMounted(true), []);

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const q = (form.elements.namedItem("q") as HTMLInputElement)?.value?.trim();
    if (q) router.push(`/casos?q=${encodeURIComponent(q)}`);
    else router.push("/casos");
  }

  return (
    <TooltipProvider delayDuration={300}>
      <header
        className="absolute top-2 left-2 right-2 z-10"
        aria-label="Barra do mapa"
      >
        <div className="grid grid-cols-3 items-center gap-4 w-full">
          {/* Esquerda: busca + ícone (estilo inspirador) */}
          <div className="flex items-center min-w-0 backdrop-blur">
            <form onSubmit={handleSearch} className="w-full max-w-md">
              <div className="relative w-full">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href="/"
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl leading-none hover:opacity-80 focus:outline-none focus-visible:ring-0"
                      aria-label="UFO Report — página principal"
                    >
                      🛸
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>UFO Report</TooltipContent>
                </Tooltip>
                <Input
                  name="q"
                  type="search"
                  placeholder="Pesquisar no UAP Report"
                  className="pl-16 pr-14 h-14 w-full bg-background/80 rounded-2xl focus-visible:ring-0 focus-visible:ring-offset-0"
                  aria-label="Pesquisar no UAP Report"
                />
                <Search className="absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              </div>
            </form>
          </div>

          {/* Centro: vazio para manter o grid */}
          <div className="min-w-0" />

          {/* Direita: ButtonGroup no mesmo estilo do bloco de busca (bg-background/80, rounded-2xl) */}
          <div className="flex items-center justify-end gap-2 min-w-0">
            <ButtonGroup className="h-12 gap-0 rounded-2xl border bg-background/80 p-0.5 backdrop-blur [&>*]:rounded-xl [&>*]:border-0">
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
        </div>
      </header>
    </TooltipProvider>
  );
}
