import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MarkdownBody } from "@/components/markdown-body";
import { renderWithProviders } from "@/test-utils";
import { buildCaseLinkIndex } from "@/wiki/markdown";

const index = buildCaseLinkIndex([{ slug: "caso-itupeva", caseCode: "0905" }]);

describe("MarkdownBody", () => {
  it("does not render a protocol-relative href as an external link", () => {
    renderWithProviders(<MarkdownBody markdown="[x](//evil.com)" index={index} />, "pt-BR");
    expect(screen.queryByRole("link", { name: "x" })).not.toBeInTheDocument();
    expect(screen.getByText("x")).toBeInTheDocument();
  });

  it("opens uppercase HTTPS links in a new tab with noopener", () => {
    renderWithProviders(
      <MarkdownBody markdown="[x](HTTPS://example.com)" index={index} />,
      "pt-BR",
    );
    const link = screen.getByRole("link", { name: "x" });
    expect(link).toHaveAttribute("href", "HTTPS://example.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders a Markdown image from a safe URL", () => {
    renderWithProviders(
      <MarkdownBody markdown="![Mapa do caso](https://storage.example.org/mapa.jpg)" index={index} />,
      "pt-BR",
    );
    expect(screen.getByRole("img", { name: "Mapa do caso" })).toHaveAttribute(
      "src",
      "https://storage.example.org/mapa.jpg",
    );
  });

  it("does not render a Drive image or an unsafe image URL", () => {
    renderWithProviders(
      <MarkdownBody
        markdown="![PDF](https://drive.google.com/file/d/abc/view) ![x](javascript:alert(1))"
        index={index}
      />,
      "pt-BR",
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "PDF" })).toHaveAttribute(
      "href",
      "https://drive.google.com/file/d/abc/view",
    );
    expect(screen.getByText("x")).toBeInTheDocument();
  });
});
