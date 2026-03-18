# SEO e performance (UAP Report)

## Core Web Vitals e mapa (LCP / JS)

A página inicial é **pesada** (Mapbox GL + muitos pins). O carregamento do mapa é **adiado no cliente** (`dynamic` + `ssr: false`) para o primeiro paint mostrar um placeholder leve — isso tende a **melhorar LCP** em relação a bloquear o thread principal com o bundle do mapa no SSR.

**O que monitorar no Google Search Console**

1. **Experiência → Core Web Vitals** (ou Relatório de experiência na página).
2. Atenção a **LCP** na URL `/` (mapa).
3. Se **INP** ou **CLS** degradarem, revisar interações do drawer/busca e layout do mapa.

**Próximas otimizações possíveis** (se o relatório apontar problema):

- Reduzir trabalho no primeiro frame (menos marcadores até zoom).
- `loading="lazy"` em imagens fora da dobra nas páginas de caso.
- Revisar tamanho do chunk do Mapbox (tree-shaking, versão).

## Domínio canônico (HTTPS / www)

1. Defina **`NEXT_PUBLIC_SITE_URL`** na Vercel com a URL **final** que você quer indexar, por exemplo:
   - `https://uap.report` **ou**
   - `https://www.uap.report`
2. O **middleware** em produção redireciona qualquer outro host (ex.: `www` se o canônico for sem `www`) para esse domínio, com **HTTPS** (308).
3. Deploys em `*.vercel.app` **não** são redirecionados (previews continuam acessíveis).
4. No painel da Vercel, associe o domínio customizado e marque o **domínio primário** alinhado ao `NEXT_PUBLIC_SITE_URL`.

## Meta descriptions dos casos

Descrições são geradas por **`buildCaseMetaDescription`** quando o texto em `seo.meta_description` é curto ou repete o título. Para controle manual, preencha **meta descriptions únicas** no CMS/dados (≥ ~55 caracteres, tom informativo).
