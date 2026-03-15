# Locales (i18n)

Translation messages for the UFO catalog. **Keys are in English** so the codebase stays readable for open-source contributors and future languages.

## Structure

- **`messages.ts`** — Documents the key convention (dot notation, namespaces).
- **`pt.ts`** — Portuguese (Brazil) strings. Single source of truth for PT.
- **`lib/i18n.ts`** — Loads messages, exposes `t(key)` and tag helpers (`getPhenomenonLabel`, etc.).

## Adding a new language

1. Create **`locales/<locale>.ts`** (e.g. `en.ts`) with the same keys as `pt.ts` and translated values.
2. In **`lib/i18n.ts`**:
   - Add the locale to the `Locale` type.
   - Import the new messages and add a `case` in `getMessages()`.
   - When you implement locale switching (e.g. user preference or `Accept-Language`), set `currentLocale` from that and call `getMessages(currentLocale)`.

## Key namespaces

| Prefix | Usage |
|--------|--------|
| `phenomenon.*` | Phenomenon tags (pouso, objeto_voador, óbito, inconclusivo) |
| `environment.*` | Environment tags (zona_rural, urbano, morro) |
| `object.formato|tamanho|material|comportamento.*` | Object taxonomy tags |
| `entity.raca|aparencia|altura|comunicacao|comportamento.*` | Entity taxonomy tags |
| `hynek.*` | Hynek scale badge labels (NL, CE_I, …) |
| `ui.stats.*` | Stats page titles and labels |

When adding a new tag (e.g. a new phenomenon), add the key to the right namespace in `pt.ts` (and any other locale). The `types/` files only define **order** and key constants; labels always come from i18n.
