"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Sun, Moon, Menu } from "lucide-react";
import { Toggle } from "@/components/ui/toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

/** Abaixo de lg (1024px): hamburger + logo; navegação no sheet (igual MapHeader). */
const HEADER_MOBILE_BREAKPOINT = 1024;

const NAV_ITEMS = [
  { href: "/", label: "Mapa" },
  { href: "/casos", label: "Casos" },
  { href: "/estatisticas", label: "Estatísticas" },
  { href: "/blog", label: "Blog" },
  { href: "/apoie", label: "Apoie" },
  { href: "/sobre", label: "Sobre" },
] as const;

export function Header() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const pathname = usePathname();
  const isMobile = useIsMobile(HEADER_MOBILE_BREAKPOINT);
  const isDark = resolvedTheme === "dark";

  useEffect(() => setMounted(true), []);

  const logoLink = (
    <Link
      href="/"
      className="flex items-center gap-2 text-lg font-bold text-foreground hover:opacity-80 shrink-0 min-w-0"
    >
      <span aria-hidden>🛸</span>
      <span>UAP Report</span>
    </Link>
  );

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
            className="h-9 rounded-md border-0 bg-transparent px-3 text-sm font-medium shadow-none transition-colors hover:bg-muted/60 focus-visible:ring-0 lg:h-10 lg:px-4"
          >
            <Link href={href} aria-current={isActive ? "page" : undefined}>
              {label}
            </Link>
          </Button>
        );
      })}
    </>
  );

  const themeToggle = (
    <Toggle
      size="sm"
      className="h-9 w-9 shrink-0 rounded border-0 shadow-none hover:bg-muted/60 focus-visible:ring-0 focus-visible:ring-offset-0 lg:h-10 lg:w-10"
      pressed={mounted ? isDark : false}
      onPressedChange={(pressed) => setTheme(pressed ? "dark" : "light")}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={mounted && isDark ? "Tema escuro" : "Tema claro"}
      title={mounted && isDark ? "Tema escuro" : "Tema claro"}
    >
      {!mounted ? (
        <span className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden />
      ) : isDark ? (
        <Moon className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden />
      ) : (
        <Sun className="h-4 w-4 lg:h-5 lg:w-5" aria-hidden />
      )}
    </Toggle>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="flex h-14 items-center gap-3 px-4 w-full max-w-full">
        {isMobile ? (
          <>
            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 shrink-0 rounded-xl focus-visible:ring-0"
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
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      aria-hidden
                    >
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
            <div className="min-w-0 flex-1">{logoLink}</div>
          </>
        ) : (
          <>
            {logoLink}
            <div className="flex-1 min-w-0" aria-hidden />
            <div className="flex items-center justify-end gap-1 shrink-0">
              <nav className="flex items-center" aria-label="Principal">
                {navLinks}
              </nav>
              {themeToggle}
            </div>
          </>
        )}
      </div>
    </header>
  );
}
