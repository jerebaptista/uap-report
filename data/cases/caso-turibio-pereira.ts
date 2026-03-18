/**
 * Caso Turíbio Pereira — schema V1.
 * Contato imediato do terceiro grau em Lins (SP), 2 de outubro de 1968.
 */
import type { CaseData } from "@/types/case-data-v1";

const RELATO = `Era quarta-feira, 2 de outubro de 1968. Por volta das 6h da manhã, Turíbio Pereira, tratorista da prefeitura de Lins, chegou ao final da Avenida da Saudade, onde havia deixado seu trator no dia anterior. O local era um barranco que deveria ser rebaixado.

Enquanto verificava o nível do óleo do diferencial, algo incomum chamou sua atenção.

h2. O objeto no barranco

Abaixo do trator, flutuando a cerca de 25 centímetros do solo, havia um objeto silencioso. Turíbio o via de cima, pois o trator estava na parte mais alta do terreno.

O objeto tinha cerca de 5 metros de comprimento e 3 de largura, formato ovalado e coloração dourada. Ao redor, havia uma espécie de plataforma. No topo, uma cúpula transparente aberta revelava o interior, onde estavam quatro assentos e um painel desconhecido.

Turíbio compararia mais tarde o formato ao de um automóvel Karmann-Ghia.

h2. Os quatro seres

Logo percebeu que não estava sozinho.

Quatro seres se moviam ao redor do objeto. Eram extremamente semelhantes entre si, mais do que suas próprias filhas gêmeas. Tinham aparência humanoide, pele lisa e rostos com traços suaves, quase infantis.

Vestiam:
- Túnicas azuis cobrindo cabeça e corpo
- Uma espécie de saia vermelha
- Sandálias com tiras enroladas até próximo aos joelhos

Cada um executava uma tarefa:
- Um permanecia na plataforma, segurando um instrumento
- Outro coletava solo com uma espécie de pá ou concha
- Um terceiro examinava o motor do trator
- O quarto, dentro da nave, operava um painel semelhante a um teclado de piano

h2. O disparo e a paralisia

Ao perceberem Turíbio, o ser que estava na plataforma levantou um objeto semelhante a uma ferramenta ou arma.

Em seguida, disparou uma pequena esfera luminosa que atingiu o abdômen de Turíbio.

Imediatamente, ele sentiu dores intensas e ficou completamente paralisado, incapaz de se mover, mas ainda consciente.

h2. A partida do objeto

Após o disparo:
- Os seres retornaram calmamente ao interior do objeto
- A plataforma foi recolhida
- A cúpula se fechou

O objeto então:
- Subiu lentamente
- Acelerou de forma abrupta
- Desapareceu em segundos, sem emitir qualquer som

h2. Socorro e consequências físicas

Gradualmente, a dor diminuiu. Com dificuldade, Turíbio desceu do trator e caminhou até a estrada.

Foi socorrido por seu amigo Ismael, que o levou até a prefeitura.

Seu estado era preocupante:
- Extremamente pálido
- Muito fraco
- Olheiras profundas
- Forte abalo emocional

Nos dias seguintes:
- Teve crises de choro
- Perdeu cerca de 13 kg em 18 dias
- Apresentou falta de apetite

h2. Interrogatório militar

Posteriormente, Turíbio foi levado a uma unidade da Aeronáutica, onde permaneceu por três dias sendo medicado e interrogado.

Há indícios de que o caso tenha sido investigado pelo SIOANI, vinculado ao IV COMAR.

h2. Avistamentos relacionados

No dia seguinte, 3 de outubro de 1968, um objeto semelhante foi observado por Milton Mioto, na região de Guapiranga.

Na noite do mesmo dia:
- O objeto perseguiu seu veículo
- Foi visto novamente por outras testemunhas

Em 4 de outubro, às 4h da manhã, o fenômeno foi novamente relatado, desta vez pelo repórter José Duarte.

h2. O segundo encontro em São Paulo

Anos depois, já vivendo em São Paulo, Turíbio relatou um novo encontro.

Ao passar sob o Viaduto Alcântara Machado, viu o mesmo objeto, imóvel sob a estrutura.

Desta vez, houve comunicação telepática:

"Não fique assustado, pois só você está nos vendo. Queremos conversar com você."

Segundo Turíbio, os seres afirmaram:
- Não serem humanos
- Viverem em um "mundo dentro do nosso mundo"
- Serem simultaneamente masculinos e femininos
- Reproduzirem-se por meio de um fluido extraído da coxa e incubado

Disseram ainda que estavam em um nível evolutivo superior e que pretendiam realizar uma experiência com ele.

Turíbio não soube afirmar se tal experiência ocorreu.

Nunca mais voltou a ver os seres.

h2. Um caso clássico de Lins

O episódio ficou marcado como um dos mais detalhados contatos imediatos do terceiro grau no Brasil.

O caso apresenta similaridades com o ocorrido no mesmo período e cidade envolvendo Maria Cintra, reforçando a concentração de relatos na região de Lins em 1968.`;

export const casoTuribioPereira: CaseData = {
  slug: "caso-turibio-pereira",
  caseTitle: "Caso Turíbio Pereira",
  report: RELATO,
  seo: {
    metaTitle: "Caso Turíbio Pereira (1968): contato imediato do terceiro grau em Lins, SP",
    metaDescription:
      "Em 2 de outubro de 1968, o tratorista Turíbio Pereira teve um encontro próximo com um objeto ovóide dourado e quatro seres humanoides na Avenida da Saudade, Lins (SP). Paralisado por um feixe, foi socorrido e interrogado pela Aeronáutica. Caso clássico da ufologia brasileira.",
    schemaMarkup: {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": "Caso Turíbio Pereira (1968): contato imediato do terceiro grau em Lins, SP",
      description:
        "Em 2 de outubro de 1968, o tratorista Turíbio Pereira teve um encontro próximo com um objeto ovóide dourado e quatro seres humanoides na Avenida da Saudade, Lins (SP). Paralisado por um feixe, foi socorrido e interrogado pela Aeronáutica. Caso clássico da ufologia brasileira.",
      image: "/casos/turibio-pereira/caso-turibio-pereira-hero.png",
      datePublished: "1968-10-02",
      keywords: "Turíbio Pereira, Lins 1968, OVNI Brasil, contato imediato terceiro grau, SIOANI, casos ufológicos brasileiros, humanoides, coleta de solo OVNI, feixe paralisante, ufologia São Paulo",
      publisher: {
        "@type": "Organization",
        name: "UAP Report",
      },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": "/casos/caso-turibio-pereira",
      },
    } as Record<string, unknown>,
    metaTags: [
      "Turíbio Pereira",
      "Lins 1968",
      "OVNI Brasil",
      "contato imediato terceiro grau",
      "SIOANI",
      "casos ufológicos brasileiros",
      "humanoides",
      "coleta de solo OVNI",
      "feixe paralisante",
      "ufologia São Paulo",
    ],
  },
  location: {
    address: {
      customName: "Esplanada, próximo ao cemitério",
      placeName: "Esplanada, próximo ao cemitério",
      street: "Av. da Saudade",
      neighborhood: "São João",
      city: "Lins",
      state: "SP",
      country: "BR",
    },
    coordinates: { latitude: -21.6570598387018, longitude: -49.7425903220258 },
    environmentTags: ["zona_rural"],
  },
  time: {
    day: 2,
    month: 10,
    year: 1968,
    timeOfDay: 6,
  },
  content: {
    heroImage: "/casos/turibio-pereira/caso-turibio-pereira-hero.png",
    casePhotos: [
      { src: "/casos/turibio-pereira/caso-turibio-pereira-foto-n.jpg", caption: "Representação do Caso Turíbio Pereira, na arte de Bruce Oliver." },
      { src: "/casos/turibio-pereira/caso-turibio-pereira-foto-medio.jpg", caption: "Registro relacionado ao caso Turíbio Pereira. Ilustração de Joseph Paiva." },
      { src: "/casos/turibio-pereira/caso-turibio-pereira-cover.webp", caption: "Imagem ilustrativa de um dos seres do Caso Turíbio Pereira." },
      { src: "/casos/turibio-pereira/caso-turibio-pereira-seres-2.jpg", caption: "Aspecto geral dos tripulantes observados em desenho feito por pesquisadores da SBEDV." },
      { src: "/casos/turibio-pereira/caso-turibio-pereira-incidente.webp", caption: "Ilustração de como os seres se pareciam." },
      { src: "/casos/turibio-pereira/caso-turibio-pereira-local.jpg", caption: "Turíbio Pereira indicando o local de surgimento do estranho objeto. Fotografia original do acervo da SBEDV." },
      { src: "/casos/turibio-pereira/caso-turibio-pereira-ufo-03.webp", caption: "Turíbio, indicando o local onde o caso ocorreu. Imagem retirada dos boletins da SBEDV." },
      { src: "/casos/turibio-pereira/caso-turibio-pereira-croqui.jpg", caption: "Desenho do objeto observado, elaborado pelos investigadores do SIOANI." },
      { src: "/casos/turibio-pereira/caso-turibio-pereira-objeto.jpg", caption: "Desenho do UFO observado por Turíbio Pereira, feito pelos pesquisadores da SBEDV." },
      { src: "/casos/turibio-pereira/caso-turibio-pereira-seres-1.jpg", caption: "Representação do caso Turíbio Pereira, na arte de Wilma Romito, para a SBEDV." },
    ],
    caseVideos: [
      { url: "https://www.youtube.com/watch?v=ACcc_597OYg", title: "" },
      { url: "https://www.youtube.com/watch?v=6TQ-7VUG8i8", title: "" },
      { url: "https://www.youtube.com/watch?v=MJdHAgGp3Lg", title: "" },
    ],
    caseAudios: [
      { url: "https://open.spotify.com/episode/4sRXuXIYwf0UE8tvuqmN7v", title: "" },
    ],
  },
  ufologistSlugs: [],
  references: {
    external: [
      { url: "https://fenomenum.com.br/caso-turibio-pereira/", pageTitle: "Caso Turíbio Pereira (Fenomenum)" },
      { url: "https://vigilia.com.br/paralisado-por-alienigenas-extraordinario-encontro-de-toribio-pereira/", pageTitle: "Paralisado por alienígenas: extraordinário encontro de Toríbio Pereira (Portal Vigília)" },
      { url: "https://ovnihoje.com/2022/06/11/o-caso-turibio-pereira-contato-imediato-em-lins-sp-brasil/", pageTitle: "O Caso Turíbio Pereira – Contato imediato em Lins, SP (OVNI Hoje)" },
      { url: "https://strangestrangestrange.com/paranormal/ufo/turibio-pereira-incident/", pageTitle: "The Turíbio Pereira Incident (Strange Strange Strange)" },
      { url: "https://oberhalbthoth.blogspot.com/2018/10/o-caso-toribio-pereira.html", pageTitle: "O Caso Toríbio (Ou Turíbio) Pereira (Oberhalb Thoth)" },
    ],
    social: {
      youtubeLinks: [
        { url: "https://www.youtube.com/watch?v=ACcc_597OYg", title: "" },
        { url: "https://www.youtube.com/watch?v=6TQ-7VUG8i8", title: "" },
        { url: "https://www.youtube.com/watch?v=MJdHAgGp3Lg", title: "" },
      ],
      spotifyLinks: [
        { url: "https://open.spotify.com/episode/4sRXuXIYwf0UE8tvuqmN7v", title: "" },
      ],
    },
    blogPosts: [],
  },
  objects: [
    {
      type: "prato_disco",
      format: "ovalado",
      size: "5m",
      material: "dourado",
      detailTags: ["cupula_transparente"],
    },
  ],
  entities: [
    {
      race: "clones_humanos",
      appearance: "androgenos",
      height: "1_80m",
      communication: "telepatica",
      behavior: "defensivo",
      clothing: ["tunica_capuz_saia_sandalias"],
    },
    {
      race: "clones_humanos",
      appearance: "androgenos",
      height: "1_80m",
      communication: "telepatica",
      behavior: "defensivo",
      clothing: ["tunica_capuz_saia_sandalias"],
    },
    {
      race: "clones_humanos",
      appearance: "androgenos",
      height: "1_80m",
      communication: "telepatica",
      behavior: "defensivo",
      clothing: ["tunica_capuz_saia_sandalias"],
    },
    {
      race: "clones_humanos",
      appearance: "androgenos",
      height: "1_80m",
      communication: "telepatica",
      behavior: "defensivo",
      clothing: ["tunica_capuz_saia_sandalias"],
    },
  ],
  envolved: [
    { personSlug: "turibio-pereira", role: "victim", ageRange: "adulto" },
  ],
  tags: {
    hynekScale: "CE_III_B",
    phenomenonTags: ["objeto_voador", "humanoide", "paralisia", "coleta_de_solo"],
    keywords: [
      "Turíbio Pereira",
      "Lins 1968",
      "OVNI Brasil",
      "contato imediato terceiro grau",
      "SIOANI",
      "casos ufológicos brasileiros",
      "humanoides",
      "coleta de solo OVNI",
      "feixe paralisante",
      "ufologia São Paulo",
    ],
  },
};
