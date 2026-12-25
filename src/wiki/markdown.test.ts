import { describe, expect, it } from "vitest";

import {
  buildCaseLinkIndex,
  parseMarkdown,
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
});
