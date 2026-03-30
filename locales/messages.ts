/**
 * i18n message keys convention (English). All translation keys use English
 * dot-notation (e.g. phenomenon.pouso, ui.stats.title). New tags/labels can
 * be added to locales/pt.ts without changing this file.
 *
 * Key namespaces:
 * - phenomenon.*, environment.*  — case taxonomy tags (incl. abducao, relacao_sexual)
 * - object.formato|tamanho|material|comportamento.*
 * - entity.raca|aparencia|altura|comunicacao|comportamento.*
 * - hynek.* — Hynek scale badge labels
 * - witness.occupation.* — involved person role (testemunha, militar, vitima, abduzido, obito, ufologo, outro)
 * - ui.stats.* — stats page labels
 * - ui.involved.* — involved section (deceased suffix, etc.)
 */
export type Messages = Record<string, string>;
