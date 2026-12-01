"use client";

import { LanguagesIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isLocale, localeCookieName, locales } from "@/i18n/config";
import { useI18n } from "@/i18n/provider";

const oneYearInSeconds = 60 * 60 * 24 * 365;

export function LocaleSwitcher() {
  const router = useRouter();
  const { locale, dictionary } = useI18n();

  function changeLocale(value: string) {
    if (!isLocale(value) || value === locale) return;
    document.cookie = `${localeCookieName}=${value}; path=/; max-age=${oneYearInSeconds}; SameSite=Lax`;
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={dictionary.locale.label}>
          <LanguagesIcon />
          <span>{locale}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>{dictionary.locale.label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={locale} onValueChange={changeLocale}>
          {locales.map((option) => (
            <DropdownMenuRadioItem key={option} value={option}>
              {dictionary.locale.names[option]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
