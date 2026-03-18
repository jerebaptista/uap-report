/** Post gerado e guardado em content/blog/posts/*.json */
export type BlogCredibility = "Alta" | "Média" | "Baixa";

export interface BlogSource {
  title: string;
  url: string;
  publisher?: string;
  publishedAt?: string;
}

export interface BlogPost {
  slug: string;
  /** Título na listagem (geralmente = h1) */
  title: string;
  /** H1 da página (pode diferir do meta_title) */
  h1?: string;
  /** SEO ≤ ~60 caracteres */
  metaTitle?: string;
  /** SEO ≤ ~155 caracteres */
  metaDescription?: string;
  excerpt: string;
  publishedAt: string;
  bodyMarkdown: string;
  sources: BlogSource[];
  /** ISO — quando o script OpenAI gerou */
  generatedAt: string;
  keywords?: string[];
  tags?: string[];
  credibilityLevel?: BlogCredibility;
  credibilityExplanation?: string;
}
