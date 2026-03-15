/**
 * Caso Maria Cintra (Caso Lins).
 * Estrutura organizada: identificação, SEO, local, tempo, tags, fotos, links, conteúdo.
 */
import type {
  CasePageData,
  CasePageAddress,
  CasePageSectionSeo,
  CasePageRelatoImage,
  CasePageSource,
  CasePageYouTubeVideo,
  CasePageSpotifyEpisode,
  CasePageMediaItem,
  CasePageObject,
  CasePageObjectItem,
  CasePageEntity,
  CasePageBeing,
} from "@/types/case-page-data";

// ——— Identificação ———
const IDENTIFICATION = {
  slug: "caso-maria-cintra",
  title: "Caso Maria Cintra",
} as const;

// ——— SEO ———
const SEO: CasePageSectionSeo = {
  title: "Caso Maria Cintra (Caso Lins) — Ufologia Brasileira",
  meta_title: "Caso Maria Cintra (1968): a enfermeira que deu água a uma visitante extraterrestre em Lins",
  meta_description:
    "Em 1968, em Lins/SP, a funcionária de hospital Maria Cintra afirmou ter encontrado uma misteriosa visitante ligada a um OVNI e até lhe oferecido água, em um dos casos mais intrigantes da ufologia brasileira.",
  tags: [
    "caso maria cintra",
    "caso lins ufologia",
    "ovni lins sp",
    "ufologia brasileira",
    "encontro imediato terceiro grau",
    "extraterrestre no brasil",
    "casos ufo brasil",
  ],
};

// ——— Local (endereço + coordenadas) ———
const ADDRESS: CasePageAddress = {
  placeName: "CAIS Clemente Ferreira (ex-Sanatório Serafim Ferreira)",
  street: "Estrada Lins-Guaiçara, Km 4",
  neighborhood: "Zona Rural",
  city: "Lins",
  state: "SP",
  country: "BR",
};

const LOCATION = {
  locationName: "Sanatório Serafim Ferreira",
  address: ADDRESS,
  latitude: -21.637599,
  longitude: -49.773668,
} as const;

// ——— Tempo (data e hora do ocorrido) ———
const TIME = {
  date: "1968-08-25",
  datePrecision: "exact" as const,
  year: 1968,
  month: 8,
  day: 25,
  hour: 5,
} as const;

// ——— Classificação (Hynek + tags por categoria) ———
const HYNEK_SCALE = "CE_III_B";

const TAGS = {
  phenomenon: ["pouso", "objeto_voador", "humanoide", "contato"],
  environment: ["zona_rural"],
  object: {
    formato: ["sino_pera"],
    tamanho: ["6_8m"],
    material: ["metalico_brilhante"],
    comportamento: ["pairando_ao_solo"],
  } satisfies CasePageObject,
  objects: [
    {
      formato: "sino_pera",
      tamanho: "6_8m",
      material: "metalico_brilhante",
      comportamento: "pairando_ao_solo",
    },
  ] satisfies CasePageObjectItem[],
  entity: {
    raca: ["nordico"],
    aparencia: ["feminina"],
    altura: ["1_60m"],
    comunicacao: ["verbal_limitada"],
    comportamento: ["calmo"],
  } satisfies CasePageEntity,
  // Um único ser no caso Maria Cintra; outros casos podem ter beings com vários itens
  beings: [
    {
      height: "1_60m",
      appearance: "feminina",
      race: "nordico",
      communication: "verbal_limitada",
      behavior: "calmo",
    },
  ] satisfies CasePageBeing[],
};

// ——— Fotos (hero + galeria do relato) ———
const PHOTOS = {
  heroImageUrl: "/casos/maria-cintra/caso-maria-cintra-hero.png",
  photosFolder: "maria-cintra",
  relatoImages: [
    { src: "/casos/maria-cintra/caso-maria-cintra.png", caption: "Maria José Cintra, testemunha principal do episódio de 1968 no Sanatório Serafim Ferreira, em Lins. A funcionária que relatou ter atendido uma visitante misteriosa e oferecido água antes do objeto decolar." },
    { src: "/casos/maria-cintra/caso-maria-cintra-janela.jpg", caption: "Janela do quarto onde Maria Cintra se encontrava, por ocasião do início do contato." },
    { src: "/casos/maria-cintra/caso-maria-cintra-porta.jpg", caption: "Maria Cintra reconstituindo o caso, por ocasião da investigação da Força Aérea Brasileira através do SIOANI." },
    { src: "/casos/maria-cintra/caso-maria-cintra-bebedouro.jpg", caption: "Maria Cintra reconstitui o momento em que enche uma vasilha de água, a pedido da Ufonauta. A senhora à direita fez o papel da alienígena." },
    { src: "/casos/maria-cintra/caso-maria-cintra-local-1.jpg", caption: "Maria Cintra indica o local no gramado do sanatório onde afirmou ter ocorrido o pouso do objeto voador não identificado." },
    { src: "/casos/maria-cintra/caso-maria-cintra-local-2.jpg", caption: "Na mesma área, Maria Cintra aponta o formato circular da marca deixada no solo associada ao pouso do objeto." },
    { src: "/casos/maria-cintra/caso-maria-cintra-local-3.jpg", caption: "O local onde o UFO pousou ficou esterilizado por algum tempo." },
    { src: "/casos/maria-cintra/caso-maria-cintra-hospital.gif", caption: "Fachada do Hospital Serafim Correa. A seta indica o quarto de Maria Cintra." },
    { src: "/casos/maria-cintra/caso-maria-cintra-croqui.jpg", caption: "Desenho elaborado por especialistas do SIOANI a partir do depoimento de Maria Cintra." },
    { src: "/casos/maria-cintra/caso-maria-cintra-desenho.gif", caption: "Desenho de Maria Cintra referente ao objeto pousado a frente do hospital." },
    { src: "/casos/maria-cintra/caso-maria-cintra-major-zani.jpg", caption: "Maria Cintra ao lado do investigador da FAB Major Zani." },
  ] as CasePageRelatoImage[],
};

// ——— Links (fontes, YouTube, Spotify, mídia de apoio) ———
const SOURCES: CasePageSource[] = [
  { url: "https://www.ovnihoje.com/2021/08/15/revisitando-o-caso-lins-o-relato-de-maria-cintra-e-suas-conexoes-com-outras-experiencias/", title: "Revisitando o caso Lins: O relato de Maria Cintra (OVNI Hoje)" },
  { url: "https://arquivoufo.eurisko.com.br/2017/09/01/caso-maria-cintra-e-leoncio-nunes-viana/", title: "Caso Maria Cintra e Leôncio Nunes Viana (Arquivo UFO)" },
  { url: "https://verdademundialblog.wordpress.com/2022/03/14/a-brasileira-que-deu-agua-a-uma-extraterrestre/", title: "A brasileira que deu água a uma extraterrestre — Caso Maria Cintra em Lins-SP (Verdade Mundial)" },
  { url: "https://vigilia.com.br/encontro-noturno-no-hospital-o-emblematico-caso-maria-cintra/", title: "Encontro noturno no hospital: o emblemático caso Maria Cintra (Portal Vigília)" },
  { url: "https://www.reddit.com/r/UFOs/comments/qjbg0h/the_maria_cintra_case_also_known_as_lins_case_1968/", title: "The Maria Cintra case / Lins case 1968 (Reddit r/UFOs)" },
  { url: "https://www.fenomenum.com.br/o-fantastico-caso-lins/", title: "O Fantástico Caso Lins (Fenomenum)" },
  { url: "https://ufos-wilson.blogspot.com/2017/04/caso-de-pouso-pesquisado-pelo-sioani-em.html", title: "Caso de pouso pesquisado pelo SIOANI em Lins-SP (Caso Maria Cintra) (Ufos-Wilson)" },
];

const YOUTUBE_VIDEOS: CasePageYouTubeVideo[] = [
  { url: "https://www.youtube.com/watch?v=tzUcqKURIPc&t=1s", title: "" },
  { url: "https://www.youtube.com/watch?v=QtSubOQj4Wk", title: "" },
  { url: "https://www.youtube.com/watch?v=H01PlryDUL8", title: "" },
  { url: "https://www.youtube.com/watch?v=y7PIBwa1gLQ", title: "" },
  { url: "https://www.youtube.com/watch?v=PxepT8WSAJc", title: "" },
  { url: "https://www.youtube.com/watch?v=QMcmum-xNlU", title: "" },
];

const SPOTIFY_PODCASTS: CasePageSpotifyEpisode[] = [
  {
    url: "https://open.spotify.com/episode/5vFPv8H1uCYY88O6G4Imhb?si=j1W7fj8KSaWzCeN518dX1A",
    title: "Hangar 18 - Ep 03 - Casos Famosos: Maria Cintra",
  },
];

const MIDIA_EMBASAMENTO: CasePageMediaItem[] = [
  { url: "https://www.youtube.com/watch?v=tzUcqKURIPc", type: "youtube", label: "Caso Maria Cintra / Caso Lins (vídeo)", title: "Caso Maria Cintra / Caso Lins (vídeo)" },
  { url: "https://open.spotify.com/episode/5vFPv8H1uCYY88O6G4Imhb?si=j1W7fj8KSaWzCeN518dX1A", type: "spotify", label: "Hangar 18 - Ep 03 - Casos Famosos: Maria Cintra", title: "Hangar 18 - Ep 03 - Casos Famosos: Maria Cintra" },
];

// ——— Conteúdo (relato + palavras-chave + envolvidos) ———
const RELATO = `O Caso Maria Cintra, também conhecido como Caso Lins, é um dos episódios mais curiosos da ufologia brasileira. O evento teria ocorrido na madrugada de 25 de agosto de 1968, no Sanatório Serafim Ferreira, na cidade de Lins, interior de São Paulo, envolvendo a funcionária do hospital Maria José Cintra.

O relato tornou-se famoso porque a testemunha afirmou ter interagido diretamente com uma visitante misteriosa que posteriormente teria entrado em uma nave desconhecida.

h2. O início do incidente

Na madrugada daquele dia, por volta das 5 horas da manhã, Maria José Cintra acordou para realizar suas orações habituais quando ouviu ruídos estranhos semelhantes a estalos vindos do pátio do hospital.

Ao olhar pela janela, ela percebeu a presença de uma figura feminina parada diante da porta do sanatório.

Pensando que poderia ser alguém procurando atendimento ou internação, Maria Cintra vestiu seu jaleco e desceu até a entrada do hospital para atender a visitante.

h2. A misteriosa visitante

Segundo o relato, a visitante tinha aparência humana, cerca de 1,60 m de altura, pele clara e vestia uma capa clara com capuz ou touca, além de um vestido de mangas longas.

A mulher carregava um recipiente metálico ou frasco alongado, que parecia indicar que estava com sede.

Quando Maria Cintra tentou conversar com a visitante, percebeu que ela falava em um idioma desconhecido, impossibilitando a comunicação direta.

Mesmo assim, entendendo que a visitante queria água, Maria a conduziu até um bebedouro do hospital.

h2. O estranho pedido de água

Maria Cintra então encheu o recipiente da visitante com água. Durante esse momento, a mulher observava atentamente o ambiente ao redor e demonstrava curiosidade por automóveis estacionados no pátio do hospital.

Depois de beber, a visitante segurou a mão da funcionária e repetiu algumas palavras que Maria descreveu como "embaúra, embaúra", antes de caminhar em direção ao jardim do hospital.

h2. O objeto estranho no pátio

Ao acompanhar a visitante com o olhar, Maria percebeu uma luz difusa surgindo sobre um canteiro do pátio.

Ali estava um objeto incomum, descrito como uma nave de formato semelhante a uma pêra ou sino, flutuando a cerca de um metro do chão.

Segundo o relato da testemunha, era possível observar mãos operando algum tipo de painel no interior da nave.

Quando a visitante se aproximou do objeto, ele teria decolado lentamente, emitindo novamente os ruídos semelhantes aos estalos que haviam sido ouvidos anteriormente.

No momento da decolagem, ocorreu um apagão elétrico no hospital, fato que também chamou atenção de outros funcionários.

h2. Evidências observadas após o evento

Após o incidente, Maria Cintra relatou o ocorrido ao administrador do hospital. Inicialmente desacreditada, ela levou os responsáveis até o local onde a nave teria pousado.

No local foram observadas:
- Pegadas no chão
- Uma depressão circular no gramado
- Vegetação chamuscada

A marca teria aproximadamente 2 metros de diâmetro e cerca de 15 cm de profundidade, características frequentemente citadas em relatos de pouso de objetos não identificados.

Investigações posteriores envolveram militares ligados ao SIOANI (Sistema de Investigação de Objetos Aéreos Não Identificados) da Aeronáutica brasileira.

h2. Repercussão do caso

Apesar da atenção inicial e das investigações, Maria Cintra acabou enfrentando descrédito e ridicularização, algo comum em relatos de encontros próximos.

Mesmo assim, o episódio permaneceu registrado na literatura ufológica brasileira e ainda hoje é considerado um caso clássico de encontro imediato com entidade associada a um OVNI.`;

const KEYWORDS = [
  "Caso Maria Cintra",
  "Caso Lins",
  "ufologia",
  "Lins",
  "Guaiçara",
  "SIOANI",
  "1968",
  "contato imediato",
  "Clemente Ferreira",
];

const ENVOLVIDOS_REFS = [{ slug: "maria-jose-cintra", role: "testemunha" as const }];

// ——— Montagem do CasePageData (estrutura plana para a UI) ———
export const casoMariaCintra: CasePageData = {
  ...IDENTIFICATION,
  country: ADDRESS.country ?? "BR",
  locationName: LOCATION.locationName,
  address: LOCATION.address,
  latitude: LOCATION.latitude,
  longitude: LOCATION.longitude,
  heroImageUrl: PHOTOS.heroImageUrl,
  date: TIME.date,
  datePrecision: TIME.datePrecision,
  year: TIME.year,
  timeOfDay: TIME.hour,
  hynekScale: HYNEK_SCALE,
  phenomenonTags: TAGS.phenomenon,
  environmentTags: TAGS.environment,
  object: TAGS.object,
  objects: TAGS.objects,
  entity: TAGS.entity,
  beings: TAGS.beings,
  sections: {
    relato: RELATO,
    seo: SEO,
    envolvidos: ENVOLVIDOS_REFS,
    relatoImages: PHOTOS.relatoImages,
    keywords: KEYWORDS,
    youtube_videos: YOUTUBE_VIDEOS,
    spotify_podcasts: SPOTIFY_PODCASTS,
    midia_embasamento: MIDIA_EMBASAMENTO,
  },
  sources: SOURCES,
  photosFolder: PHOTOS.photosFolder,
  blogPosts: [],
};
