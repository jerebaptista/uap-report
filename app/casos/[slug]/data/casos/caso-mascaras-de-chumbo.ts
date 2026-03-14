/**
 * Dados do Caso das Máscaras de Chumbo (Morro do Vintém, Niterói).
 */
import type { CasePageData } from "@/types/case-page-data";

const RELATO = `h2. O misterioso Caso das Máscaras de Chumbo

Em agosto de 1966, um episódio ocorrido no Morro do Vintém, em Niterói (RJ), tornou-se um dos maiores mistérios da história brasileira. Dois homens foram encontrados mortos em circunstâncias incomuns, usando máscaras feitas de chumbo sobre os olhos e deixando um bilhete com instruções enigmáticas.

As vítimas eram Manoel Pereira da Cruz e Miguel José Viana, técnicos em eletrônica da cidade de Campos dos Goytacazes. O caso ficou conhecido como Caso das Máscaras de Chumbo e permanece sem solução até hoje.

h2. A viagem até Niterói

No dia 17 de agosto de 1966, Manoel Pereira da Cruz e Miguel José Viana saíram de Campos dos Goytacazes com destino à cidade de Niterói.

Às famílias, os dois informaram que fariam uma viagem relacionada ao trabalho, possivelmente para adquirir equipamentos eletrônicos.

Ao chegar a Niterói, os dois foram vistos realizando algumas compras. Em uma loja local, adquiriram capas de chuva. Em um bar próximo ao Morro do Vintém, compraram uma garrafa de água mineral.

Funcionários do estabelecimento relataram posteriormente que um dos homens parecia ansioso e consultava o relógio com frequência, como se aguardasse um horário específico.

h2. A subida ao Morro do Vintém

Após as compras, Manoel Pereira da Cruz e Miguel José Viana seguiram em direção ao Morro do Vintém, uma área elevada situada no bairro Santa Rosa.

A partir desse momento, não houve mais registros confiáveis sobre o que aconteceu com os dois técnicos.

h2. Relato de luzes no morro

Na noite do dia 17 de agosto, a moradora Gracinda Barbosa Coutinho de Souza relatou ter visto luzes incomuns sobre o Morro do Vintém enquanto passava de carro pela região.

O relato foi mencionado posteriormente durante as investigações e chamou a atenção de pesquisadores interessados em fenômenos aéreos não identificados.

h2. A descoberta dos corpos

Alguns dias depois, os corpos foram encontrados por Jorge da Costa Alves, um jovem de 18 anos que subia o Morro do Vintém para empinar pipas.

Durante a subida, Jorge percebeu dois homens deitados lado a lado em meio à vegetação. Ao se aproximar, percebeu que eles não se moviam.

A descoberta foi comunicada a moradores da região e as autoridades foram acionadas para investigar o local.

h2. Objetos encontrados na cena

Quando policiais chegaram ao topo do morro, encontraram diversos objetos incomuns próximos aos corpos:

- Duas máscaras feitas de chumbo posicionadas sobre os olhos das vítimas.
- Uma garrafa de água mineral vazia.
- Duas toalhas cuidadosamente dobradas.
- Um pedaço de papel laminado usado como recipiente improvisado.
- Anotações com fórmulas relacionadas à eletrônica.
- Um bilhete contendo instruções enigmáticas.

O bilhete dizia:

- 16:30 estar no local determinado.
- 18:30 ingerir cápsulas.
- Após efeito proteger metais.
- Aguardar sinal máscara.

Nenhuma cápsula foi encontrada no local.

h2. Autópsia e investigação

Os exames realizados no Instituto Médico Legal não encontraram sinais de violência nos corpos de Manoel Pereira da Cruz e Miguel José Viana.

No entanto, devido ao estado de decomposição quando os exames foram realizados, não foi possível determinar se substâncias químicas haviam sido ingeridas.

A causa da morte acabou sendo registrada oficialmente como indeterminada.

h2. Interesse da ufologia

Com o passar dos anos, o caso chamou a atenção de pesquisadores da área de ufologia.

Entre os estudiosos que analisaram o episódio está o ufólogo Jacques Vallée, que incluiu o caso em discussões sobre eventos incomuns envolvendo possíveis tentativas humanas de contato com fenômenos desconhecidos.

h2. Um enigma que permanece

Décadas após o ocorrido, o Caso das Máscaras de Chumbo continua cercado de perguntas sem resposta.

A presença das máscaras de chumbo, o bilhete com instruções enigmáticas e a ausência de uma causa clara para a morte mantêm o episódio como um dos maiores mistérios da história criminal brasileira.`;

export const casoMascarasDeChumbo: CasePageData = {
  slug: "caso-mascaras-de-chumbo",
  title: "Caso das Máscaras de Chumbo",
  summary:
    "Em 1966, dois técnicos em eletrônica foram encontrados mortos no Morro do Vintém, em Niterói, usando máscaras de chumbo e deixando um bilhete enigmático. O caso permanece um dos maiores mistérios do Brasil.",
  heroImageUrl: null,
  locationName: "Morro do Vintém, Santa Rosa, Niterói - RJ",
  latitude: -22.8896,
  longitude: -43.1153,
  date: "1966-08-20",
  datePrecision: "exact",
  year: 1966,
  phenomenonType: "luz_no_ceu",
  environmentType: "urbano",
  credibilityType: "testemunha_civil",
  hynekScale: "CE_II",
  categories: ["avistamento", "misterio"],
  sections: {
    relato: RELATO,
    tags: [
      "mascaras de chumbo",
      "caso mascaras de chumbo",
      "morro do vintem",
      "ufologia brasil",
      "misterio brasileiro",
      "ovni brasil",
      "casos ufo brasil",
      "niteroi misterio",
      "lead masks case",
      "fenomenos inexplicados",
    ],
    envolvidos: [
      { name: "Manoel Pereira da Cruz", occupation: "vitima" },
      { name: "Miguel José Viana", occupation: "vitima" },
      { name: "Jorge da Costa", occupation: "testemunha" },
      { name: "Gracinda Barbosa Coutinho de Souza", occupation: "testemunha" },
      { name: "Jacques Vallée", occupation: "ufologo" },
    ],
    seo: {
      title: "Caso das Máscaras de Chumbo (1966) — Ufologia Brasileira",
      meta_title: "Caso das Máscaras de Chumbo (1966): O misterioso episódio do Morro do Vintém",
      meta_description:
        "Em 1966, dois técnicos em eletrônica foram encontrados mortos no Morro do Vintém, em Niterói, usando máscaras de chumbo e deixando um bilhete enigmático. O caso permanece um dos maiores mistérios do Brasil.",
      slug: "caso-mascaras-de-chumbo",
      keywords: [
        "Máscaras de chumbo",
        "Morro do Vintém",
        "Niterói",
        "1966",
        "mistério brasileiro",
        "ufologia",
      ],
    },
    spotify_podcasts: [
      { url: "https://open.spotify.com/episode/0rI9B2xJAnu61aBHfDL0if", title: "" },
      { url: "https://open.spotify.com/episode/0sHA8vtrnlbgfg8MvEmiAF", title: "" },
    ],
    youtube_videos: [
      { url: "https://www.youtube.com/watch?v=JjqCQEjgzk4&rco=1", title: "" },
      { url: "https://www.youtube.com/watch?v=0zNoZuBDONY", title: "" },
      { url: "https://www.youtube.com/watch?v=FyhUfq59a1I", title: "" },
      { url: "https://www.youtube.com/watch?v=BQoFBcOxEYE", title: "" },
    ],
    links_externos: [
      { url: "https://fenomenum.com.br/o-caso-das-mascaras-de-chumbo/", title: "O caso das máscaras de chumbo (Fenomenum)" },
      { url: "https://observatorio3setor.org.br/o-caso-das-mascaras-de-chumbo-e-um-dos-maiores-misterios-do-pais/", title: "O caso das máscaras de chumbo (Observatório 3º Setor)" },
      { url: "https://aventurasnahistoria.com.br/noticias/reportagem/o-caso-das-mascaras-de-chumbo.phtml", title: "O caso das máscaras de chumbo (Aventuras na História)" },
      { url: "https://aventurasnahistoria.com.br/noticias/almanaque/silencio-pistas-soltas-e-teorias-5-fatos-insolitos-sobre-o-misterio-das-mascaras-de-chumbo.phtml", title: "Silêncio, pistas soltas e teorias — máscaras de chumbo (Aventuras na História)" },
      { url: "https://www.reddit.com/r/UnresolvedMysteries/comments/2cj17c/the_lead_masks_case/", title: "The Lead Masks Case (Reddit)" },
      { url: "https://www.reddit.com/r/UnresolvedMysteries/comments/mza4vm/lead_masks_case_the_discrepancy_that_makes_no/", title: "Lead Masks Case — the discrepancy (Reddit)" },
    ],
  },
  sources: [
    { url: "https://fenomenum.com.br/o-caso-das-mascaras-de-chumbo/", title: "O caso das máscaras de chumbo (Fenomenum)" },
    { url: "https://observatorio3setor.org.br/o-caso-das-mascaras-de-chumbo-e-um-dos-maiores-misterios-do-pais/", title: "O caso das máscaras de chumbo (Observatório 3º Setor)" },
    { url: "https://aventurasnahistoria.com.br/noticias/reportagem/o-caso-das-mascaras-de-chumbo.phtml", title: "O caso das máscaras de chumbo (Aventuras na História)" },
    { url: "https://aventurasnahistoria.com.br/noticias/almanaque/silencio-pistas-soltas-e-teorias-5-fatos-insolitos-sobre-o-misterio-das-mascaras-de-chumbo.phtml", title: "Silêncio, pistas soltas e teorias (Aventuras na História)" },
    { url: "https://www.reddit.com/r/UnresolvedMysteries/comments/2cj17c/the_lead_masks_case/", title: "The Lead Masks Case (Reddit)" },
    { url: "https://www.reddit.com/r/UnresolvedMysteries/comments/mza4vm/lead_masks_case_the_discrepancy_that_makes_no/", title: "Lead Masks Case — the discrepancy (Reddit)" },
  ],
  photos: [],
  caseUfologists: [],
  blogPosts: [],
};
