import Link from "next/link";

import { getRequestDictionary } from "@/i18n/server";
import { translate } from "@/i18n/translate";
import { footerNavigationItems } from "@/lib/navigation";

export async function SiteFooter() {
  const { dictionary } = await getRequestDictionary();

  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <p className="font-medium text-foreground">{dictionary.site.name}</p>
          <p className="max-w-md">{dictionary.footer.note}</p>
        </div>

        <div className="flex flex-col gap-3 md:items-end">
          <nav
            aria-label={dictionary.navigation.footerLabel}
            className="flex items-center gap-4"
          >
            {footerNavigationItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                {translate(dictionary, item.labelKey)}
              </Link>
            ))}
          </nav>
          <p>
            © {new Date().getFullYear()} {dictionary.site.name}.{" "}
            {dictionary.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
