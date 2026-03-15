"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { Sun, Moon, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";

export function Header() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentQ = searchParams.get("q") ?? "";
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
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <div className="grid grid-cols-3 h-14 items-center gap-4 px-4 w-full">
          {/* Esquerda: logo + busca (próximo ao título, gap-6) */}
          <div className="flex items-center gap-6 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground hover:opacity-90 shrink-0"
            >
              <span aria-hidden>🛸</span>
              <span>UAP Report</span>
            </Link>
            <form onSubmit={handleSearch} className="flex-1 min-w-0 max-w-md">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  name="q"
                  type="search"
                  placeholder="Buscar casos..."
                  className="pl-9 h-9 w-full"
                  aria-label="Buscar casos"
                  defaultValue={currentQ}
                />
              </div>
            </form>
          </div>

          {/* Centro: vazio (para equilíbrio do grid) */}
          <div className="min-w-0" />

          {/* Direita: navegação + tema */}
          <nav className="flex items-center justify-end gap-2 min-w-0">
            <NavigationMenu>
              <NavigationMenuList className="gap-1">
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link href="/mapa" className={navigationMenuTriggerStyle()}>
                      Mapa
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link href="/casos" className={navigationMenuTriggerStyle()}>
                      Casos
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link href="/estatisticas" className={navigationMenuTriggerStyle()}>
                      Estatísticas
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link href="/blog" className={navigationMenuTriggerStyle()}>
                      Blog
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link href="/apoiadores" className={navigationMenuTriggerStyle()}>
                      Apoiadores
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link href="/sobre" className={navigationMenuTriggerStyle()}>
                      Sobre
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              </NavigationMenuList>
            </NavigationMenu>
            <Toggle
              size="sm"
              className="h-9 w-9 p-0"
              pressed={mounted ? isDark : false}
              onPressedChange={(pressed) => setTheme(pressed ? "dark" : "light")}
              onClick={() => setTheme(isDark ? "light" : "dark")}
              aria-label={mounted && isDark ? "Tema escuro" : "Tema claro"}
              title={mounted && isDark ? "Tema escuro" : "Tema claro"}
            >
              {!mounted ? (
                <span className="h-4 w-4" aria-hidden />
              ) : isDark ? (
                <Moon className="h-4 w-4" aria-hidden />
              ) : (
                <Sun className="h-4 w-4" aria-hidden />
              )}
            </Toggle>
          </nav>
        </div>
    </header>
  );
}
