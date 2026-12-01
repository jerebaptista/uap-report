import { render } from "@testing-library/react";

import { ThemeProvider } from "@/components/theme-provider";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { I18nProvider } from "@/i18n/provider";

export function renderWithProviders(ui: React.ReactNode, locale: Locale) {
  return render(
    <ThemeProvider attribute="class" defaultTheme="light">
      <I18nProvider locale={locale} dictionary={getDictionary(locale)}>
        {ui}
      </I18nProvider>
    </ThemeProvider>,
  );
}
