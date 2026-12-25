export const ptBR = {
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
    footerLabel: "Links institucionais",
  },
  footer: {
    note: "Casos documentados a partir de fontes públicas citadas em cada registro.",
    rights: "Todos os direitos reservados.",
  },
  institutional: {
    contact: {
      title: "Correções e contato",
      body: "Para corrigir uma informação ou pedir a retirada de um registro do acervo, escreva para o endereço abaixo e indique a página e a fonte envolvidas.",
      action: "Enviar e-mail",
      unavailable: "O endereço de contato será divulgado em breve.",
    },
  },
  theme: {
    toggle: "Alternar tema claro ou escuro",
  },
  locale: {
    label: "Idioma",
    names: {
      "pt-BR": "Português (Brasil)",
      "pt-PT": "Português (Portugal)",
    },
  },
  common: {
    comingSoon: "Em breve",
  },
  map: {
    label: "Mapa interativo de casos",
    empty: {
      title: "Nenhum caso publicado ainda",
      description:
        "Quando houver casos publicados com localização, eles aparecerão aqui, agrupados no mapa.",
    },
    selection: {
      close: "Fechar detalhes do caso",
      preview: "Prévia do caso",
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
      CITY_CENTROID: "Centro do município",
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
        "Nenhum caso corresponde à busca e aos filtros escolhidos. Tente outra cidade ou limpe os filtros.",
      clear: "Limpar busca e filtros",
    },
    controls: {
      zoomIn: "Aproximar",
      zoomOut: "Afastar",
      resetBearing: "Orientar o mapa para o norte",
      toggleAttribution: "Mostrar ou ocultar os créditos do mapa",
      mapFeedback: "Enviar comentário sobre o mapa",
    },
  },
  timeline: {
    label: "Linha do tempo dos casos",
    startYear: "Ano inicial",
    endYear: "Ano final",
    range: "{from} a {to}",
    summary: "{visible} de {total} casos no período",
    reset: "Mostrar todos os anos",
  },
  search: {
    label: "Buscar casos por cidade",
    placeholder: "Buscar por cidade",
  },
  filters: {
    label: "Filtros do mapa",
    state: "Estado",
    allStates: "Todos os estados",
    datePrecision: "Precisão da data",
    locationPrecision: "Precisão do local",
    clear: "Limpar busca e filtros",
  },
  metrics: {
    coverageLabel: "Casos na base",
    coverage: "{count} casos lidos, sem filtro de status.",
    emptyTitle: "Nenhum caso para mostrar",
    emptyDescription:
      "Quando a base estiver disponível, a contagem aparece aqui.",
    errorTitle: "Não foi possível ler os casos",
    errorDescription:
      "A leitura da base falhou. Tente de novo em instantes.",
    retry: "Tentar de novo",
    failuresTitle: "Casos fora da métrica",
    failuresDescription:
      "Estes registros falharam na validação e não entram na contagem.",
    failureItem: "{caseCode}: {field}",
    unknownCaseCode: "sem código",
    gridLabel: "Grade de métricas",
    chartView: "Gráfico",
    tableView: "Tabela",
    viewToggle: "Alternar gráfico ou tabela",
    excluded: "{count} fora da métrica",
    tableItem: "Item",
    tableValue: "Valor",
    searchLabel: "Buscar no recorte",
    searchPlaceholder: "Cidade, UF ou título",
    filtersLabel: "Filtros das métricas",
    decade: "Década",
    year: "Ano",
    month: "Mês",
    uf: "UF",
    region: "Região",
    city: "Cidade",
    hynek: "Hynek",
    vallee: "Vallée",
    period: "Período do dia",
    hour: "Hora",
    viewLabel: "Modo de visão",
    seriesLabel: "Série",
    geoLabel: "Mapa",
    hynekViewLabel: "Hynek",
    series: {
      year: "Ano",
      decade: "Década",
      month: "Mês",
      day: "Dia",
    },
    geo: {
      uf: "Por UF",
      pins: "Pinos",
    },
    hynekView: {
      scale: "Escala",
      matrix: "Cruzamento",
    },
    regions: {
      norte: "Norte",
      nordeste: "Nordeste",
      "centro-oeste": "Centro-Oeste",
      sudeste: "Sudeste",
      sul: "Sul",
    },
    periods: {
      DAWN: "Madrugada",
      MORNING: "Manhã",
      AFTERNOON: "Tarde",
      EVENING: "Anoitecer",
      NIGHT: "Noite",
      UNKNOWN: "Não informado",
    },
    dimensions: {
      q: "Busca",
      decade: "Década",
      year: "Ano",
      month: "Mês",
      ym: "Ano e mês",
      md: "Dia",
      uf: "UF",
      region: "Região",
      city: "Cidade",
      hynek: "Hynek",
      vallee: "Vallée",
      period: "Período",
      hour: "Hora",
      effect: "Efeito",
      environment: "Ambiente",
    },
    chip: "{label}: {value}",
    clear: "Limpar filtros",
    resultCount: "{visible} de {total} casos no recorte",
    historyTitle: "Série histórica",
    historyCoverage: "{included} de {total} casos com ano.",
    historyExcluded: "{count} sem ano",
    historySeriesToggle: "Alternar série por ano ou década",
    tablePeriod: "Período",
    tableCount: "Casos",
    tableShare: "Percentual",
  },
  pages: {
    home: {
      title: "Métricas",
      description:
        "Números de todos os casos da base, sem filtro de status.",
    },
    cases: {
      title: "Casos",
      description:
        "Lista completa de casos, com filtros por período, região e tipo de ocorrência.",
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
        "O que é o UAP Report, como os casos são pesquisados e como as fontes são citadas.",
      sections: {
        mission: {
          title: "O que é o UAP Report",
          body: "Um arquivo aberto e orientado a mapa para documentar ocorrências ufológicas, começando pelo Brasil e preparado para casos de outros países. O objetivo é reunir, num só lugar, o que as fontes públicas registram sobre cada caso.",
        },
        sources: {
          title: "Como as fontes são citadas",
          body: "Cada caso aponta para as fontes públicas em que se baseia, como matérias, livros, documentos oficiais e arquivos. Afirmações sem fonte não entram. Quando a fonte não informa um dado, o campo fica em branco e aparece como não especificado.",
        },
        facts: {
          title: "Fato documentado e hipótese",
          body: "O texto separa o que a fonte documenta das explicações propostas por pesquisadores ou pelo público. Uma hipótese nunca é apresentada como fato, e o site não atribui nota de veracidade aos relatos.",
        },
        people: {
          title: "Pessoas citadas nas fontes",
          body: "Testemunhas e envolvidos aparecem como as fontes públicas citadas os descrevem, sempre com atribuição. Não completamos biografias nem deduzimos idade, sexo ou profissão. Telefone, documento, endereço residencial, e-mail e redes sociais não são publicados.",
        },
        uncertainty: {
          title: "Local e data com incerteza",
          body: "Muitos relatos antigos não trazem coordenadas exatas nem horário. O mapa mostra o grau de precisão de cada local e de cada data, sem inventar exatidão e sem deslocar pontos artificialmente.",
        },
      },
    },
    privacy: {
      title: "Privacidade",
      description:
        "Como tratamos os dados exibidos no site e os dados de navegação dos visitantes.",
      sections: {
        archive: {
          title: "O acervo segue fontes públicas",
          body: "As informações publicadas vêm de fontes públicas citadas em cada caso. O site reproduz o que essas fontes documentam e indica de onde cada dado foi tirado.",
        },
        people: {
          title: "Pessoas e dados que não publicamos",
          body: "Nome, papel e descrição de testemunhas e envolvidos são publicados quando a fonte citada os traz. Mesmo que uma fonte os mencione de passagem, não publicamos telefone, documento, endereço residencial completo, e-mail nem redes sociais.",
        },
        submissions: {
          title: "Relatos enviados por visitantes",
          body: "Quando o envio de relatos estiver disponível, quem enviar o próprio relato poderá pedir que ele seja publicado sem nome. Essa opção vale só para o relato enviado por quem o escreveu e não apaga nomes que já constam em matérias, livros ou documentos oficiais.",
        },
        requests: {
          title: "Retificação ou remoção",
          body: "Quem encontrar um dado incorreto ou quiser a retirada de informações sobre si pode pedir a retificação ou a remoção pelo canal de contato desta página. Cada pedido é analisado com base na fonte citada.",
        },
        browsing: {
          title: "Dados de navegação",
          body: "O site guarda no seu navegador apenas as preferências de idioma, num cookie chamado locale, e de tema claro ou escuro. Não usamos cookies de publicidade nem ferramentas de análise de comportamento. O provedor de hospedagem pode registrar dados técnicos de acesso, como o endereço IP, para operar e proteger o serviço.",
        },
      },
    },
  },
};

export type Dictionary = typeof ptBR;
