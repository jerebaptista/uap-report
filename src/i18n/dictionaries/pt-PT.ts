import type { Dictionary } from "./pt-BR";

export const ptPT: Dictionary = {
  site: {
    name: "UAP Report",
    description:
      "Arquivo aberto de casos ufológicos, com fontes públicas, pessoas envolvidas e análises de padrões.",
  },
  navigation: {
    label: "Navegação principal",
    home: "Métricas",
    cases: "Casos",
    people: "Pessoas",
    analytics: "Análises",
    about: "Sobre",
    privacy: "Privacidade",
    footerLabel: "Ligações institucionais",
  },
  footer: {
    note: "Casos documentados a partir de fontes públicas citadas em cada registo.",
    rights: "Todos os direitos reservados.",
  },
  institutional: {
    contact: {
      title: "Correções e contacto",
      body: "Para corrigir uma informação ou pedir a remoção de um registo do acervo, escreva para o endereço abaixo e indique a página e a fonte em causa.",
      action: "Enviar correio eletrónico",
      unavailable: "O endereço de contacto será divulgado brevemente.",
    },
  },
  theme: {
    toggle: "Alternar entre tema claro e escuro",
  },
  locale: {
    label: "Idioma",
    names: {
      "pt-BR": "Português (Brasil)",
      "pt-PT": "Português (Portugal)",
    },
  },
  common: {
    comingSoon: "Brevemente",
  },
  map: {
    label: "Mapa interativo de casos",
    empty: {
      title: "Ainda não há casos publicados",
      description:
        "Quando houver casos publicados com localização, eles aparecerão aqui, agrupados no mapa.",
    },
    selection: {
      close: "Fechar detalhes do caso",
      preview: "Pré-visualização do caso",
      sameLocation: "Casos neste mesmo local",
      date: "Data",
      place: "Local",
      noPlace: "não informado",
      precision: "Precisão do local",
      uncertainty: "Raio de incerteza",
      noRadius: "não informado",
      decade: "Década de {year}",
      approximate: "Por volta de {year}",
    },
    precision: {
      EXACT_SITE: "Local exato",
      NEIGHBORHOOD: "Bairro",
      CITY_CENTROID: "Centro do concelho",
      STATE_CENTROID: "Centro do estado",
      REGION_APPROX: "Região aproximada",
      COUNTRY_CENTROID: "Centro do país",
      UNKNOWN: "Desconhecida",
    },
    datePrecision: {
      EXACT: "Data exata",
      MONTH: "Mês",
      YEAR: "Ano",
      DECADE: "Década",
      APPROXIMATE: "Aproximada",
    },
    noResults: {
      title: "Nenhum caso encontrado",
      description:
        "Nenhum caso corresponde à pesquisa e aos filtros escolhidos. Tente outra cidade ou limpe os filtros.",
      clear: "Limpar pesquisa e filtros",
    },
    controls: {
      zoomIn: "Aproximar",
      zoomOut: "Afastar",
      resetBearing: "Orientar o mapa para norte",
      toggleAttribution: "Mostrar ou ocultar os créditos do mapa",
      mapFeedback: "Enviar comentário sobre o mapa",
    },
  },
  timeline: {
    label: "Cronologia dos casos",
    startYear: "Ano inicial",
    endYear: "Ano final",
    range: "{from} a {to}",
    summary: "{visible} de {total} casos no período",
    reset: "Mostrar todos os anos",
  },
  search: {
    label: "Pesquisar casos por cidade",
    placeholder: "Pesquisar por cidade",
  },
  filters: {
    label: "Filtros do mapa",
    state: "Estado",
    allStates: "Todos os estados",
    datePrecision: "Precisão da data",
    locationPrecision: "Precisão do local",
    clear: "Limpar pesquisa e filtros",
  },
  metrics: {
    coverageLabel: "Casos na base",
    coverage: "{count} casos lidos, sem filtro de estado.",
    emptyTitle: "Nenhum caso para mostrar",
    emptyDescription:
      "Quando a base estiver disponível, a contagem aparece aqui.",
    errorTitle: "Não foi possível ler os casos",
    errorDescription:
      "A leitura da base falhou. Tente novamente dentro de instantes.",
    retry: "Tentar novamente",
    failuresTitle: "Casos fora da métrica",
    failuresDescription:
      "Estes registos falharam na validação e não entram na contagem.",
    failureItem: "{caseCode}: {field}",
    unknownCaseCode: "sem código",
    gridLabel: "Grelha de métricas",
    chartView: "Gráfico",
    tableView: "Tabela",
    viewToggle: "Alternar entre gráfico e tabela",
    excluded: "{count} fora da métrica",
    tableItem: "Item",
    tableValue: "Valor",
  },
  wiki: {
    filtersLabel: "Filtros",
    searchLabel: "Pesquisar casos",
    searchPlaceholder: "Título, código, slug ou distrito",
    year: "Ano",
    month: "Mês",
    tag: "Etiqueta",
    clear: "Limpar filtros",
    chip: "{label}: {value}",
    count: "{count} casos na lista.",
    filtered: "{visible} de {total} casos neste recorte",
    emptyTitle: "Nenhum caso para mostrar",
    emptyDescription: "Quando a base estiver disponível, os casos aparecem aqui.",
    noResultsTitle: "Nenhum caso neste recorte",
    noResultsDescription:
      "Nenhum caso corresponde à pesquisa e aos filtros. Limpe os filtros ou tente outro termo.",
    errorTitle: "Não foi possível ler os casos",
    errorDescription: "A leitura da base falhou. Tente novamente dentro de instantes.",
    retry: "Tentar novamente",
    failuresTitle: "Casos fora da lista",
    failuresDescription:
      "Estes registos falharam na validação e não entram na lista.",
    failureItem: "{caseCode}: {field}",
    unknownCaseCode: "sem código",
    listLabel: "Casos",
    articleBadge: "Artigo",
    backToList: "Voltar à lista",
    missingTitle: "Caso não encontrado",
    missingDescription: "Este endereço não corresponde a um caso da lista.",
    caseBodyTitle: "Caso",
    caseSheetTitle: "Ficha do caso",
    bodyMissing: "Este caso ainda não tem texto.",
    sourcesTitle: "Fontes",
    mediaTitle: "Multimédia",
    documentFallback: "Documento",
    mediaFallback: "Multimédia do caso",
    shareLabel: "Ligação desta página",
    months: {
      "1": "Janeiro",
      "2": "Fevereiro",
      "3": "Março",
      "4": "Abril",
      "5": "Maio",
      "6": "Junho",
      "7": "Julho",
      "8": "Agosto",
      "9": "Setembro",
      "10": "Outubro",
      "11": "Novembro",
      "12": "Dezembro",
    },
  },
  pages: {
    home: {
      title: "Métricas",
      description:
        "Números de todos os casos da base, sem filtro de estado.",
    },
    cases: {
      title: "Casos",
      description:
        "Todos os casos da base, com pesquisa por texto, ano e mês.",
    },
    people: {
      title: "Pessoas",
      description:
        "Testemunhas e envolvidos citados nas fontes públicas, com perfil e papel em cada caso.",
    },
    analytics: {
      title: "Análises",
      description:
        "Gráficos e padrões por período, região e perfil das pessoas envolvidas.",
    },
    about: {
      title: "Sobre",
      description:
        "O que é o UAP Report, como os casos são investigados e como as fontes são citadas.",
      sections: {
        mission: {
          title: "O que é o UAP Report",
          body: "Um arquivo aberto e orientado para o mapa que documenta ocorrências ufológicas, começando pelo Brasil e preparado para casos de outros países. O objetivo é reunir, num só lugar, o que as fontes públicas registam sobre cada caso.",
        },
        sources: {
          title: "Como as fontes são citadas",
          body: "Cada caso remete para as fontes públicas em que se baseia, como notícias, livros, documentos oficiais e arquivos. Afirmações sem fonte não entram. Quando a fonte não indica um dado, o campo fica em branco e surge como não especificado.",
        },
        facts: {
          title: "Facto documentado e hipótese",
          body: "O texto separa o que a fonte documenta das explicações propostas por investigadores ou pelo público. Uma hipótese nunca é apresentada como facto, e o site não atribui classificação de veracidade aos relatos.",
        },
        people: {
          title: "Pessoas citadas nas fontes",
          body: "Testemunhas e envolvidos surgem tal como as fontes públicas citadas os descrevem, sempre com atribuição. Não completamos biografias nem deduzimos idade, sexo ou profissão. Telefone, documento, morada, correio eletrónico e redes sociais não são publicados.",
        },
        uncertainty: {
          title: "Local e data com incerteza",
          body: "Muitos relatos antigos não trazem coordenadas exatas nem hora. O mapa mostra o grau de precisão de cada local e de cada data, sem inventar exatidão e sem deslocar pontos artificialmente.",
        },
      },
    },
    privacy: {
      title: "Privacidade",
      description:
        "Como tratamos os dados apresentados no site e os dados de navegação dos visitantes.",
      sections: {
        archive: {
          title: "O acervo segue fontes públicas",
          body: "As informações publicadas provêm de fontes públicas citadas em cada caso. O site reproduz o que essas fontes documentam e indica de onde cada dado foi retirado.",
        },
        people: {
          title: "Pessoas e dados que não publicamos",
          body: "Nome, papel e descrição de testemunhas e envolvidos são publicados quando a fonte citada os apresenta. Mesmo que uma fonte os mencione de passagem, não publicamos telefone, documento, morada completa, correio eletrónico nem redes sociais.",
        },
        submissions: {
          title: "Relatos enviados por visitantes",
          body: "Quando o envio de relatos estiver disponível, quem enviar o próprio relato poderá pedir que seja publicado sem nome. Esta opção aplica-se apenas ao relato enviado por quem o escreveu e não apaga nomes que já constam de notícias, livros ou documentos oficiais.",
        },
        requests: {
          title: "Retificação ou remoção",
          body: "Quem encontrar um dado incorreto, quiser a retirada de informações sobre si, ou for autor de uma multimédia e pedir a remoção, pode escrever através do canal de contacto desta página. Indique a página e o material. Cada pedido é analisado com base na fonte citada.",
        },
        browsing: {
          title: "Dados de navegação",
          body: "O site guarda no seu navegador apenas as preferências de idioma, num cookie chamado locale, e de tema claro ou escuro. Não usamos cookies de publicidade nem ferramentas de análise de comportamento. O fornecedor de alojamento pode registar dados técnicos de acesso, como o endereço IP, para operar e proteger o serviço.",
        },
      },
    },
  },
};
