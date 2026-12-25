import type { MessageKey } from "@/i18n/translate";

export type NavigationItem = {
  href: string;
  labelKey: MessageKey;
};

export const navigationItems: NavigationItem[] = [
  { href: "/", labelKey: "navigation.home" },
  { href: "/cases", labelKey: "navigation.cases" },
];

export const footerNavigationItems: NavigationItem[] = [
  { href: "/about", labelKey: "navigation.about" },
  { href: "/privacy", labelKey: "navigation.privacy" },
];

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}
