"use client";

import { OrbitIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { useI18n } from "@/i18n/provider";
import { translate } from "@/i18n/translate";
import { isActivePath, navigationItems } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const { dictionary } = useI18n();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-xl font-heading text-base font-semibold tracking-tight"
        >
          <span className="flex size-8 items-center justify-center rounded-xl bg-sage/25 text-primary">
            <OrbitIcon className="size-4" />
          </span>
          {dictionary.site.name}
        </Link>

        <nav
          aria-label={dictionary.navigation.label}
          className="-mx-2 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-2"
        >
          {navigationItems.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-xl px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                  active && "bg-secondary text-secondary-foreground",
                )}
              >
                {translate(dictionary, item.labelKey)}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          <Separator orientation="vertical" className="mr-1 h-6" />
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
