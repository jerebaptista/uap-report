"use client";

import type { ReactNode } from "react";
import Link from "next/link";

/** Markdown mínimo: parágrafos, **negrito**, ## título, [texto](url) */
export function BlogBody({ markdown }: { markdown: string }) {
  const trimmed = markdown?.trim() ?? "";
  if (!trimmed) return null;

  const blocks = trimmed.split(/\n\n+/).filter(Boolean);

  function renderInline(text: string) {
    const linkRe = /\[([^\]]+)\]\(([^)]+)\)/g;
    const boldRe = /\*\*([^*]+)\*\*/g;
    const parts: ReactNode[] = [];
    let i = 0;
    let key = 0;
    const combined: Array<{ type: "text" | "link" | "bold"; a?: string; b?: string; start: number; end: number }> = [];
    let m: RegExpExecArray | null;
    const s = text;
    linkRe.lastIndex = 0;
    while ((m = linkRe.exec(s)) !== null) {
      combined.push({ type: "link", a: m[1], b: m[2], start: m.index, end: m.index + m[0].length });
    }
    boldRe.lastIndex = 0;
    while ((m = boldRe.exec(s)) !== null) {
      combined.push({ type: "bold", a: m[1], start: m.index, end: m.index + m[0].length });
    }
    combined.sort((x, y) => x.start - y.start);
    const merged: typeof combined = [];
    for (const c of combined) {
      const overlap = merged.some((u) => !(c.end <= u.start || c.start >= u.end));
      if (!overlap) merged.push(c);
    }
    merged.sort((x, y) => x.start - y.start);
    for (const seg of merged) {
      if (seg.start > i) parts.push(<span key={key++}>{s.slice(i, seg.start)}</span>);
      if (seg.type === "link" && seg.b)
        parts.push(
          <Link key={key++} href={seg.b} className="text-primary underline underline-offset-2" target="_blank" rel="noopener noreferrer">
            {seg.a}
          </Link>
        );
      else if (seg.type === "bold" && seg.a) parts.push(<strong key={key++}>{seg.a}</strong>);
      i = seg.end;
    }
    if (i < s.length) parts.push(<span key={key++}>{s.slice(i)}</span>);
    return parts.length ? parts : text;
  }

  return (
    <div className="prose prose-neutral dark:prose-invert max-w-none text-base text-foreground/90 space-y-4">
      {blocks.map((block, idx) => {
        if (block.startsWith("## ")) {
          return (
            <h2 key={idx} className="text-xl font-semibold mt-8 mb-3 scroll-mt-20">
              {block.replace(/^##\s+/, "").trim()}
            </h2>
          );
        }
        if (block.startsWith("### ")) {
          return (
            <h3 key={idx} className="text-lg font-semibold mt-6 mb-2">
              {block.replace(/^###\s+/, "").trim()}
            </h3>
          );
        }
        if (block.startsWith("- ")) {
          const items = block.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.replace(/^-\s+/, ""));
          return (
            <ul key={idx} className="list-disc list-inside space-y-1 my-4">
              {items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="leading-relaxed whitespace-pre-line">
            {renderInline(block)}
          </p>
        );
      })}
    </div>
  );
}
