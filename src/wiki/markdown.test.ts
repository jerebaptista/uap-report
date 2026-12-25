import { describe, expect, it } from "vitest";

import {
  buildCaseLinkIndex,
  parseMarkdown,
  resolveCaseTarget,
  stripFrontmatter,
  type MarkdownInline,
} from "./markdown";

const index = buildCaseLinkIndex([
  { slug: "caso-itupeva", caseCode: "0905" },
  { slug: "horror-em-aracariguama", caseCode: "6893" },
  { slug: "caso-ceres", caseCode: "8780" },
]);

function collectCaseLinks(nodes: MarkdownInline[], found: string[]) {
  for (const node of nodes) {
    if (node.type === "caseLink") found.push(node.slug);
    if ("children" in node) collectCaseLinks(node.children, found);
  }
}

function collectLinks(nodes: MarkdownInline[], found: Array<{ href: string }>) {
  for (const node of nodes) {
    if (node.type === "link") found.push({ href: node.href });
    if ("children" in node) collectLinks(node.children, found);
  }
}

function collectImages(nodes: MarkdownInline[], found: Array<{ src: string; alt: string }>) {
  for (const node of nodes) {
    if (node.type === "image") found.push({ src: node.src, alt: node.alt });
    if ("children" in node) collectImages(node.children, found);
  }
}

function images(markdown: string) {
  const found: Array<{ src: string; alt: string }> = [];
  for (const block of parseMarkdown(markdown, index)) {
    if (block.type === "list") {
      for (const item of block.items) collectImages(item, found);
    } else if (block.type === "table") {
      for (const cell of block.headers) collectImages(cell, found);
      for (const row of block.rows) {
        for (const cell of row) collectImages(cell, found);
      }
    } else if ("children" in block) {
      collectImages(block.children, found);
    }
  }
  return found;
}

function links(markdown: string) {
  const found: Array<{ href: string }> = [];
  for (const block of parseMarkdown(markdown, index)) {
    if (block.type === "list") {
      for (const item of block.items) collectLinks(item, found);
    } else if (block.type === "table") {
      for (const cell of block.headers) collectLinks(cell, found);
      for (const row of block.rows) {
        for (const cell of row) collectLinks(cell, found);
      }
    } else if ("children" in block) {
      collectLinks(block.children, found);
    }
  }
  return found;
}

function plainText(markdown: string) {
  const blocks = parseMarkdown(markdown, index);
  return blocks
    .map((block) => {
      if (!("children" in block)) return "";
      return block.children
        .map((node) => (node.type === "text" ? node.value : ""))
        .join("");
    })
    .join("");
}

function caseLinks(markdown: string) {
  const found: string[] = [];
  for (const block of parseMarkdown(markdown, index)) {
    if (block.type === "list") {
      for (const item of block.items) collectCaseLinks(item, found);
    } else if (block.type === "table") {
      for (const cell of block.headers) collectCaseLinks(cell, found);
      for (const row of block.rows) {
        for (const cell of row) collectCaseLinks(cell, found);
      }
    } else if ("children" in block) {
      collectCaseLinks(block.children, found);
    }
  }
  return found;
}

describe("parseMarkdown", () => {
  it("opens a case from an explicit slug, case_code, or case: link", () => {
    expect(caseLinks("Veja [[caso-itupeva]] e [[0905]].")).toEqual([
      "caso-itupeva",
      "caso-itupeva",
    ]);
    expect(caseLinks("[Itupeva](caso-itupeva)")).toEqual(["caso-itupeva"]);
    expect(caseLinks("[Itupeva](/cases/caso-itupeva)")).toEqual(["caso-itupeva"]);
    expect(caseLinks("[Ceres](case:8780)")).toEqual(["caso-ceres"]);
    expect(caseLinks("[[8780_caso-ceres]]")).toEqual(["caso-ceres"]);
    expect(caseLinks("[Ceres](case:caso-ceres)")).toEqual(["caso-ceres"]);
  });

  it("leaves a matching word as text when the markup is missing", () => {
    const blocks = parseMarkdown("O caso Itupeva e o codigo 0905.", index);
    expect(caseLinks("O caso Itupeva e o codigo 0905.")).toEqual([]);
    expect(blocks[0]).toMatchObject({ type: "paragraph" });
    if (blocks[0].type === "paragraph") {
      expect(blocks[0].children).toEqual([
        { type: "text", value: "O caso Itupeva e o codigo 0905." },
      ]);
    }
  });

  it("does not treat media or unknown wiki targets as cases", () => {
    expect(caseLinks("[[media/caso.jpg]] e [[status]]")).toEqual([]);
  });

  it("keeps an external source link as an external link", () => {
    const blocks = parseMarkdown(
      "[horror-em-aracariguama](https://fenomenum.com.br/horror-em-aracariguama/)",
      index,
    );
    expect(blocks[0]).toMatchObject({ type: "paragraph" });
    if (blocks[0].type === "paragraph") {
      expect(blocks[0].children[0]).toMatchObject({
        type: "link",
        href: "https://fenomenum.com.br/horror-em-aracariguama/",
      });
    }
  });

  it("strips YAML frontmatter and reads a table", () => {
    const blocks = parseMarkdown(
      '---\nid: "0905"\nslug: caso-itupeva\n---\n\n# Caso Itupeva\n\n| Campo | Valor |\n|---|---|\n| Ano | 1997 |\n',
      index,
    );
    expect(blocks.map((block) => block.type)).toEqual(["heading", "table"]);
  });

  it("does not treat a leading horizontal rule as YAML frontmatter", () => {
    const source = "---\n\nTexto depois da linha.\n\n---\n";
    expect(stripFrontmatter(source)).toBe(source);
    const blocks = parseMarkdown(source, index);
    expect(blocks.map((block) => block.type)).toEqual(["hr", "paragraph", "hr"]);
  });

  it("keeps balanced parentheses and optional titles in Markdown URLs", () => {
    expect(links("[Varginha](https://pt.wikipedia.org/wiki/Caso_Varginha_(Brasil))")).toEqual([
      { href: "https://pt.wikipedia.org/wiki/Caso_Varginha_(Brasil)" },
    ]);
    expect(links('[Fonte](https://example.org/fonte "Arquivo")')).toEqual([
      { href: "https://example.org/fonte" },
    ]);
  });

  it("does not turn a protocol-relative href into an external link", () => {
    expect(links("[x](//evil.com)")).toEqual([]);
    expect(plainText("[x](//evil.com)")).toBe("x");
  });

  it("keeps Object.prototype names as plain text", () => {
    expect(resolveCaseTarget("toString", index)).toBeNull();
    expect(resolveCaseTarget("constructor", index)).toBeNull();
    expect(caseLinks("[[toString]]")).toEqual([]);
    expect(plainText("[[toString]]")).toBe("toString");
    expect(caseLinks("[x](constructor)")).toEqual([]);
    expect(plainText("[x](constructor)")).toBe("x");
  });

  it("reads Markdown images and keeps an unsafe image as alt text", () => {
    expect(images("![Mapa](https://storage.example.org/mapa.jpg)")).toEqual([
      { src: "https://storage.example.org/mapa.jpg", alt: "Mapa" },
    ]);
    expect(images("![Croqui](/media/croqui.jpg)")).toEqual([
      { src: "/media/croqui.jpg", alt: "Croqui" },
    ]);
    expect(images("![x](javascript:alert(1))")).toEqual([]);
    expect(plainText("![x](javascript:alert(1))")).toBe("x");
    expect(links("![Mapa](https://storage.example.org/mapa.jpg)")).toEqual([]);
  });
});
