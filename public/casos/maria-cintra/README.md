# Imagens do Caso Maria Cintra

Imagens do relato ficam nesta pasta. A **hero** fica no topo da página; a **primeira da galeria** é a capa do caso.

## Taxonomia sugerida

| Padrão | Uso | Exemplo |
|--------|-----|---------|
| `caso-maria-cintra-hero.{ext}` | Imagem do topo da página (hero) | `caso-maria-cintra-hero.png` |
| `caso-maria-cintra.{ext}` | Primeira imagem da galeria (capa do caso) | `caso-maria-cintra.png` |
| `caso-maria-cintra-{código}.{ext}` | Demais imagens do relato (ordem definida em `relatoImages`) | `caso-maria-cintra-janela.jpg`, `caso-maria-cintra-porta.jpg`, `caso-maria-cintra-bebedouro.jpg`, `caso-maria-cintra-local-1.jpg`, etc. |

- **Hero:** uma por caso, proporção adequada para banner (ex.: 21:9).
- **Capa:** representa o caso; é a primeira foto da galeria.
- **Relato:** sufixos descritivos opcionais (`-janela`, `-porta`, `-local-1`, `-major-zani`, etc.) para facilitar identificação. A ordem de exibição e as legendas são definidas em `sections.relatoImages` no arquivo do caso.

## Imagem de perfil dos envolvidos

Fotos de envolvidos (ex.: Maria José Cintra) ficam em **`/public/envolvidos/`**, com o slug do envolvido: `maria-jose-cintra.png`. Ver `public/envolvidos/README.md`.
