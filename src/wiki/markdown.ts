export type CaseLinkIndex = {
  slugs: Record<string, string>;
  codes: Record<string, string>;
};

export function buildCaseLinkIndex(
  cases: ReadonlyArray<{ slug: string; caseCode: string | null }>,
): CaseLinkIndex {
  const slugs: Record<string, string> = Object.create(null);
  const codes: Record<string, string> = Object.create(null);
  for (const record of cases) {
    slugs[record.slug] = record.slug;
    if (record.caseCode !== null) codes[record.caseCode] = record.slug;
  }
  return { slugs, codes };
}

function stripCasePrefix(raw: string): string {
  const target = raw.trim().replace(/\/+$/, "");
  if (target.toLowerCase().startsWith("case:")) return target.slice(5).trim();
  return target;
}

function lookupCase(map: Record<string, string>, key: string): string | null {
  return Object.hasOwn(map, key) ? map[key] : null;
}

export function resolveCaseTarget(raw: string, index: CaseLinkIndex): string | null {
  const target = stripCasePrefix(raw);
  if (target === "") return null;
  if (/^\d{4}$/.test(target)) return lookupCase(index.codes, target);
  if (target.startsWith("/cases/")) {
    return resolveCaseTarget(target.slice("/cases/".length), index);
  }
  const coded = /^(\d{4})[_-](.+)$/.exec(target);
  if (coded) {
    return lookupCase(index.codes, coded[1]) ?? lookupCase(index.slugs, coded[2]);
  }
  return lookupCase(index.slugs, target);
}

export type MarkdownInline =
  | { type: "text"; value: string }
  | { type: "strong"; children: MarkdownInline[] }
  | { type: "em"; children: MarkdownInline[] }
  | { type: "code"; value: string }
  | { type: "link"; href: string; children: MarkdownInline[] }
  | { type: "caseLink"; slug: string; children: MarkdownInline[] }
  | { type: "image"; src: string; alt: string };

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; children: MarkdownInline[] }
  | { type: "paragraph"; children: MarkdownInline[] }
  | { type: "list"; ordered: boolean; items: MarkdownInline[][] }
  | { type: "table"; headers: MarkdownInline[][]; rows: MarkdownInline[][][] }
  | { type: "quote"; children: MarkdownInline[] }
  | { type: "hr" };

export function stripFrontmatter(source: string): string {
  const text = source.replace(/^\uFEFF/, "");
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (match === null) return text;
  if (!/^[\t ]*[\w.-]+\s*:/m.test(match[1])) return text;
  return text.slice(match[0].length).replace(/^\s+/, "");
}

function isSafeHref(href: string): boolean {
  return /^(https?:\/\/|\/(?!\/))/i.test(href);
}

function readMarkdownDestination(
  source: string,
  start: number,
): { href: string; end: number } | null {
  let i = start;
  while (source[i] === " " || source[i] === "\t") i += 1;
  if (i >= source.length) return null;

  let href = "";
  if (source[i] === "<") {
    const close = source.indexOf(">", i + 1);
    if (close === -1) return null;
    href = source.slice(i + 1, close).trim();
    i = close + 1;
  } else {
    let depth = 0;
    while (i < source.length) {
      const ch = source[i];
      if (ch === " " || ch === "\t" || ch === "\n") break;
      if (ch === "(") {
        depth += 1;
        href += ch;
        i += 1;
        continue;
      }
      if (ch === ")") {
        if (depth === 0) break;
        depth -= 1;
        href += ch;
        i += 1;
        continue;
      }
      href += ch;
      i += 1;
    }
  }
  if (href === "") return null;

  while (source[i] === " " || source[i] === "\t") i += 1;
  if (source[i] === '"' || source[i] === "'") {
    const quote = source[i];
    const close = source.indexOf(quote, i + 1);
    if (close === -1) return null;
    i = close + 1;
    while (source[i] === " " || source[i] === "\t") i += 1;
  }
  if (source[i] !== ")") return null;
  return { href, end: i + 1 };
}

function parseInlines(source: string, index: CaseLinkIndex): MarkdownInline[] {
  const nodes: MarkdownInline[] = [];
  let rest = source;

  const pushText = (value: string) => {
    if (value === "") return;
    const last = nodes[nodes.length - 1];
    if (last?.type === "text") last.value += value;
    else nodes.push({ type: "text", value });
  };

  while (rest.length > 0) {
    const wiki = /^\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/.exec(rest);
    if (wiki) {
      const slug = resolveCaseTarget(wiki[1], index);
      const label = wiki[2] ?? wiki[1];
      if (slug !== null) {
        nodes.push({ type: "caseLink", slug, children: parseInlines(label, index) });
      } else {
        pushText(label);
      }
      rest = rest.slice(wiki[0].length);
      continue;
    }

    const mdImage = /^!\[([^\]]*)\]\(/.exec(rest);
    if (mdImage) {
      const destination = readMarkdownDestination(rest, mdImage[0].length);
      if (destination !== null) {
        const href = destination.href;
        const alt = mdImage[1];
        if (isSafeHref(href)) {
          nodes.push({ type: "image", src: href, alt });
        } else if (alt !== "") {
          pushText(alt);
        }
        rest = rest.slice(destination.end);
        continue;
      }
    }

    const mdLink = /^\[([^\]]+)\]\(/.exec(rest);
    if (mdLink) {
      const destination = readMarkdownDestination(rest, mdLink[0].length);
      if (destination !== null) {
        const href = destination.href;
        const children = parseInlines(mdLink[1], index);
        const slug = resolveCaseTarget(href, index);
        if (slug !== null) {
          nodes.push({ type: "caseLink", slug, children });
        } else if (isSafeHref(href)) {
          nodes.push({ type: "link", href, children });
        } else {
          nodes.push(...children);
        }
        rest = rest.slice(destination.end);
        continue;
      }
    }

    const code = /^`([^`]+)`/.exec(rest);
    if (code) {
      nodes.push({ type: "code", value: code[1] });
      rest = rest.slice(code[0].length);
      continue;
    }

    const strong = /^\*\*([^*]+)\*\*/.exec(rest);
    if (strong) {
      nodes.push({ type: "strong", children: parseInlines(strong[1], index) });
      rest = rest.slice(strong[0].length);
      continue;
    }

    const em = /^\*([^*]+)\*/.exec(rest);
    if (em) {
      nodes.push({ type: "em", children: parseInlines(em[1], index) });
      rest = rest.slice(em[0].length);
      continue;
    }

    pushText(rest[0]);
    rest = rest.slice(1);
  }

  return nodes;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function isTableLine(line: string): boolean {
  return line.trim().startsWith("|");
}

export function parseMarkdown(source: string, index: CaseLinkIndex): MarkdownBlock[] {
  const lines = stripFrontmatter(source).replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i += 1;
      continue;
    }

    if (/^---+$/.test(line.trim()) || /^\*\*\*+$/.test(line.trim())) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length as 1 | 2 | 3 | 4 | 5 | 6,
        children: parseInlines(heading[2].trim(), index),
      });
      i += 1;
      continue;
    }

    if (isTableLine(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line).map((cell) => parseInlines(cell, index));
      i += 2;
      const rows: MarkdownInline[][][] = [];
      while (i < lines.length && isTableLine(lines[i]) && !isTableSeparator(lines[i])) {
        rows.push(splitTableRow(lines[i]).map((cell) => parseInlines(cell, index)));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    const unordered = /^[-*]\s+(.+)$/.exec(line);
    const ordered = /^\d+\.\s+(.+)$/.exec(line);
    if (unordered || ordered) {
      const isOrdered = ordered !== null;
      const items: MarkdownInline[][] = [];
      while (i < lines.length) {
        const item = isOrdered
          ? /^\d+\.\s+(.+)$/.exec(lines[i])
          : /^[-*]\s+(.+)$/.exec(lines[i]);
        if (!item) break;
        items.push(parseInlines(item[1], index));
        i += 1;
      }
      blocks.push({ type: "list", ordered: isOrdered, items });
      continue;
    }

    if (line.startsWith("> ")) {
      const quoted: string[] = [];
      while (i < lines.length && lines[i].startsWith("> ")) {
        quoted.push(lines[i].slice(2));
        i += 1;
      }
      blocks.push({ type: "quote", children: parseInlines(quoted.join(" "), index) });
      continue;
    }

    const paragraph: string[] = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^[-*]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i]) &&
      !isTableLine(lines[i]) &&
      !lines[i].startsWith("> ")
    ) {
      paragraph.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: "paragraph", children: parseInlines(paragraph.join(" "), index) });
  }

  return blocks;
}
