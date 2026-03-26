/**
 * Regra de UI: com nome do local preenchido → "Nome, Cidade/UF" (se houver cidade e UF).
 * Com nome vazio → apenas "Cidade/UF" (nunca repetir cidade como “nome do local”).
 */

export function formatCityUfShort(city?: string | null, state?: string | null): string {
  if (city?.trim() && state?.trim()) {
    return `${city.trim()}/${state.trim().toUpperCase()}`;
  }
  return "";
}

/**
 * Linha única para pin, topo do caso, etc.:
 * - `locationName` vazio → só cidade/UF
 * - `locationName` preenchido → nome + cidade/UF quando existir UF
 */
export function formatCaseLocationDisplay(opts: {
  locationName?: string | null;
  city?: string | null;
  state?: string | null;
}): string {
  const name = opts.locationName?.trim() ?? "";
  const cityUf = formatCityUfShort(opts.city, opts.state);
  if (!name) return cityUf;
  return cityUf ? `${name}, ${cityUf}` : name;
}
