/**
 * Caso João Prestes Filho — Araçariguama (SP), 4 de março de 1946.
 * CE-II (efeitos físicos / relato de queimaduras associado a fenômeno luminoso).
 */
import type { CaseData } from "@/types/case-data-v1";

const RELATO = `Era 4 de março de 1946, em Araçariguama, interior de São Paulo, quando o tropeiro João Prestes Filho retornava para casa após um dia comum.

O local era isolado, cercado por matas e silêncio. Nada indicava que aquele seria o último dia de sua vida.

h2. A luz na casa

Ao entrar em casa e abrir a janela, algo inesperado aconteceu.

Uma luz intensa, descrita como uma "tocha de fogo", invadiu o ambiente e atingiu diretamente seu corpo.

Em segundos, João caiu no chão, tomado por uma sensação de calor extremo. Seu corpo começou a queimar, principalmente da cintura para cima. Desesperado, tentou se proteger enrolando-se em uma manta.

h2. Caminhada até a vila

Mesmo gravemente ferido, conseguiu caminhar por mais de dois quilômetros até a vila.

Quando chegou, seu estado era crítico. Testemunhas relataram queimaduras severas, sem explicação aparente. Ainda consciente, João repetia que havia sido atacado por algo "de outro mundo".

h2. Morte e mistério

Ele não resistiu.

Morreu antes de chegar ao hospital.

O mais inquietante é que nada em sua casa foi queimado. Não havia sinais de incêndio, luta ou qualquer causa conhecida que explicasse o ocorrido.

Na região, relatos de "bolas de fogo" já eram frequentes. Fenômenos luminosos cruzavam o céu, surgiam das montanhas e, às vezes, desciam até o solo.

Décadas depois, o caso continuaria sendo lembrado como um dos episódios mais perturbadores da ufologia brasileira.

Um homem morto por uma luz.

Sem explicação.`;

/** Meta tags únicas: Google, schema.org e busca interna. */
const META_TAGS = [
  "joão prestes filho",
  "caso joão prestes",
  "o homem que derreteu",
  "homem que derreteu brasil",
  "araçariguama sp",
  "são roque ufologia",
  "interior de são paulo ovni",
  "caso ufologico brasil",
  "ufologia brasileira",
  "ovni brasil 1946",
  "luz misteriosa",
  "luz estranha",
  "bola de fogo",
  "tocha de fogo",
  "fenômeno luminoso",
  "luz que queimou",
  "fogo do céu",
  "queimaduras inexplicáveis",
  "morte por luz",
  "corpo queimado sem fogo",
  "ataque de luz",
  "radiação desconhecida",
  "efeito físico ovni",
  "fenômeno anômalo",
  "boitata",
  "mãe do ouro",
  "caso inexplicável",
  "morte misteriosa",
  "luz sobrenatural",
  "evento inexplicável",
];

export const casoJoaoPrestesFilho: CaseData = {
  slug: "caso-joao-prestes-filho",
  caseTitle: "Caso João Prestes Filho",
  report: RELATO,
  seo: {
    metaTitle: "Caso João Prestes Filho: o homem que derreteu",
    metaDescription:
      "Em 1946, em Araçariguama (SP), João Prestes Filho morreu após ser atingido por uma misteriosa luz que causou queimaduras fatais.",
    metaTags: META_TAGS,
    schemaMarkup: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: "Caso João Prestes Filho: O homem que derreteu",
      description:
        "Em 1946, em Araçariguama (SP), João Prestes Filho morreu após ser atingido por uma misteriosa luz que causou queimaduras fatais.",
      image: "/casos/joao-prestes-filho/joao-prestes-filho-hero.png",
      datePublished: "1946-03-04",
      keywords: META_TAGS.join(", "),
      publisher: {
        "@type": "Organization",
        name: "UAP Report",
      },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": "/casos/caso-joao-prestes-filho",
      },
    } as Record<string, unknown>,
  },
  location: {
    address: {
      city: "Araçariguama",
      state: "SP",
      country: "BR",
    },
    coordinates: { latitude: -23.435803, longitude: -47.077021 },
    environmentTags: ["zona_rural"],
  },
  time: {
    day: 4,
    month: 3,
    year: 1946,
    timeOfDay: null,
  },
  content: {
    heroImage: "/casos/joao-prestes-filho/joao-prestes-filho-hero.png",
    casePhotos: [
      {
        src: "/casos/joao-prestes-filho/joao-prestes-filho-pablo-villarrubia-irma-foto.webp",
        caption:
          "Pablo Villarrubia Mauso ao lado da irmã de João Prestes, que segura a foto de seu irmão com a esposa.",
      },
      {
        src: "/casos/joao-prestes-filho/joao-prestes-filho-ilustracao-luz-01.jpg",
        caption: "Representação do momento em que João Prestes é atingido pela luz misteriosa",
      },
      {
        src: "/casos/joao-prestes-filho/joao-prestes-filho-ilustracao-luz-02.jpg",
        caption: "Representação do momento em que João Prestes é atingido pela luz misteriosa.",
      },
    ],
    caseVideos: [
      { url: "https://www.youtube.com/watch?v=NGdEyce7cCk", title: "" },
      { url: "https://www.youtube.com/watch?v=GG-iiCXv2ic", title: "" },
      { url: "https://www.youtube.com/watch?v=1ErZMfNyUr0", title: "" },
      { url: "https://www.youtube.com/watch?v=bXXAGwORAgc", title: "" },
      { url: "https://www.youtube.com/watch?v=PNFFgwVVP-k", title: "" },
      { url: "https://www.youtube.com/watch?v=mcha2e_6MKs", title: "" },
    ],
    caseAudios: [
      { url: "https://open.spotify.com/episode/4ekVTdP1feQR12Nroibwwa?si=hUWUsgjPSbSnurASZghpbw&nd=1&dlsi=3f6faa049a604089", title: "" },
      { url: "https://open.spotify.com/episode/5ovyelWiaxu0fcGnd4jump", title: "" },
    ],
  },
  ufologistSlugs: [],
  references: {
    external: [
      { url: "https://fenomenum.com.br/horror-em-aracariguama/", pageTitle: "Horror em Araçariguama (Fenomenum)" },
      { url: "https://ufo.com.br/relembrando-o-caso-joao-prestes-filho-65-anos-depois/", pageTitle: "Relembrando o caso João Prestes Filho (UFO.com.br)" },
      { url: "https://www.podcastcdd.com.br/post/47-jo%C3%A3o-prestes-o-homem-que-derreteu-mist%C3%A9rios", pageTitle: "João Prestes — O homem que derreteu (Podcast CDD)" },
      { url: "https://www.megacurioso.com.br/misterios/117128-joao-prestes-filho-foi-derretido-por-uma-luz-em-aracariguama.htm", pageTitle: "João Prestes Filho e a luz em Araçariguama (Mega Curioso)" },
      { url: "https://portalexpressaoregional.com/documentario-o-homem-que-derreteu-caso-joao-prestes-explora-misterio-em-aracariguama/", pageTitle: "Documentário O homem que derreteu (Portal Expressão Regional)" },
      { url: "https://jornaldascidades.com.br/1030-2/", pageTitle: "Caso João Prestes (Jornal das Cidades)" },
    ],
    social: {
      youtubeLinks: [
        { url: "https://www.youtube.com/watch?v=NGdEyce7cCk", title: "" },
        { url: "https://www.youtube.com/watch?v=GG-iiCXv2ic", title: "" },
        { url: "https://www.youtube.com/watch?v=1ErZMfNyUr0", title: "" },
        { url: "https://www.youtube.com/watch?v=bXXAGwORAgc", title: "" },
        { url: "https://www.youtube.com/watch?v=PNFFgwVVP-k", title: "" },
        { url: "https://www.youtube.com/watch?v=mcha2e_6MKs", title: "" },
      ],
      spotifyLinks: [
        { url: "https://open.spotify.com/episode/4ekVTdP1feQR12Nroibwwa?si=hUWUsgjPSbSnurASZghpbw&nd=1&dlsi=3f6faa049a604089", title: "" },
        { url: "https://open.spotify.com/episode/5ovyelWiaxu0fcGnd4jump", title: "" },
      ],
    },
    blogPosts: [],
  },
  objects: [],
  entities: [],
  envolved: [{ personSlug: "joao-prestes-filho", role: "death", age: 44 }],
  tags: {
    hynekScale: "CE_II",
    phenomenonTags: ["objeto_voador", "óbito"],
  },
};
