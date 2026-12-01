import type { MessageKey } from "@/i18n/translate";

export type NavigationItem = {
  href: string;
  labelKey: MessageKey;
};

export const navigationItems: NavigationItem[] = [
  { href: "/", labelKey: "navigation.home" },
  { href: "/cases", labelKey: "navigation.cases" },
  { href: "/people", labelKey: "navigation.people" },
  { href: "/analytics", labelKey: "navigation.analytics" },
  { href: "/about", labelKey: "navigation.about" },
];

export const footerNavigationItems: NavigationItem[] = [
  { href: "/about", labelKey: "navigation.about" },
  { href: "/privacy", labelKey: "navigation.privacy" },
];

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}
