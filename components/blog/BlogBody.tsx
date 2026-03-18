"use client";

import type { ReactNode } from "react";
import Link from "next/link";

type Segment =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "p"; text: string };

function isSpecialLine(raw: string): boolean {
  const t = raw.trim();
  if (!t) return false;
  if (t.startsWith("### ")) return true;
  if (t.startsWith("## ")) return true;
  if (/^[-*]\s/.test(t)) return true;
  if (/^\d{1,2}\.\s/.test(t)) return true;
  return false;
}

/** Separa títulos (##/###), listas (-/* ou numeradas) e parágrafos. */
function parseMarkdownSegments(markdown: string): Segment[] {
  const lines = markdown.split(/\r?\n/);
  const out: Segment[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i++;
      continue;
    }

    if (line.startsWith("### ")) {
      out.push({ type: "h3", text: line.slice(4).trim() });
      i++;
      continue;
    }

    if (line.startsWith("## ")) {
      out.push({ type: "h2", text: line.slice(3).trim() });
      i++;
      continue;
    }

    if (/^[-*]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const t = lines[i].trim();
        if (!t) break;
        if (/^[-*]\s/.test(t)) {
          items.push(t.replace(/^[-*]\s+/, ""));
          i++;
        } else break;
      }
      if (items.length) out.push({ type: "ul", items });
      continue;
    }

    if (/^\d{1,2}\.\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const t = lines[i].trim();
        if (!t) break;
        if (/^\d{1,2}\.\s/.test(t)) {
          items.push(t.replace(/^\d{1,2}\.\s+/, ""));
          i++;
        } else break;
      }
      if (items.length) out.push({ type: "ol", items });
      continue;
    }

    const para: string[] = [line];
    i++;
    while (i < lines.length) {
      const next = lines[i];
      const nt = next.trim();
      if (!nt) break;
      if (isSpecialLine(next)) break;
      para.push(nt);
      i++;
    }
    out.push({ type: "p", text: para.join(" ") });
  }

  return out;
}

function renderInline(text: string) {
  const linkRe = /\[([^\]]+)\]\(([^)]+)\)/g;
  const boldRe = /\*\*([^*]+)\*\*/g;
  const parts: ReactNode[] = [];
  let idx = 0;
  let key = 0;
  const combined: Array<{
    type: "text" | "link" | "bold";
    a?: string;
    b?: string;
    start: number;
    end: number;
  }> = [];
  let m: RegExpExecArray | null;
  const s = text;
  linkRe.lastIndex = 0;
  while ((m = linkRe.exec(s)) !== null) {
    combined.push({
      type: "link",
      a: m[1],
      b: m[2],
      start: m.index,
      end: m.index + m[0].length,
    });
  }
  boldRe.lastIndex = 0;
  while ((m = boldRe.exec(s)) !== null) {
    combined.push({
      type: "bold",
      a: m[1],
      start: m.index,
      end: m.index + m[0].length,
    });
  }
  combined.sort((x, y) => x.start - y.start);
  const merged: typeof combined = [];
  for (const c of combined) {
    const overlap = merged.some((u) => !(c.end <= u.start || c.start >= u.end));
    if (!overlap) merged.push(c);
  }
  merged.sort((x, y) => x.start - y.start);
  for (const seg of merged) {
    if (seg.start > idx) parts.push(<span key={key++}>{s.slice(idx, seg.start)}</span>);
    if (seg.type === "link" && seg.b)
      parts.push(
        <Link
          key={key++}
          href={seg.b}
          className="font-medium text-primary underline decoration-primary/40 underline-offset-[3px] hover:decoration-primary"
          target="_blank"
          rel="noopener noreferrer"
        >
          {seg.a}
        </Link>
      );
    else if (seg.type === "bold" && seg.a)
      parts.push(
        <strong key={key++} className="font-semibold text-foreground">
          {seg.a}
        </strong>
      );
    idx = seg.end;
  }
  if (idx < s.length) parts.push(<span key={key++}>{s.slice(idx)}</span>);
  return parts.length ? parts : text;
}

export function BlogBody({ markdown }: { markdown: string }) {
  const trimmed = markdown?.trim() ?? "";
  if (!trimmed) return null;

  const segments = parseMarkdownSegments(trimmed);

  return (
    <div className="blog-body max-w-none">
      {segments.map((seg, i) => {
        if (seg.type === "h2") {
          return (
            <h2
              key={i}
              className="blog-body-h2 scroll-mt-24 text-2xl font-bold tracking-tight text-foreground mt-12 mb-3 first:mt-0"
            >
              {seg.text}
            </h2>
          );
        }
        if (seg.type === "h3") {
          return (
            <h3
              key={i}
              className="blog-body-h3 mt-8 mb-2 text-lg font-semibold text-foreground"
            >
              {seg.text}
            </h3>
          );
        }
        if (seg.type === "ul") {
          return (
            <ul
              key={i}
              className="blog-body-list my-4 list-disc list-outside space-y-2 pl-6 text-[17px] leading-relaxed text-foreground/70"
            >
              {seg.items.map((item, j) => (
                <li key={j} className="pl-1">
                  {renderInline(item)}
                </li>
              ))}
            </ul>
          );
        }
        if (seg.type === "ol") {
          return (
            <ol
              key={i}
              className="blog-body-list-ol my-4 list-decimal list-outside space-y-2 pl-6 text-[17px] leading-relaxed text-foreground/70"
            >
              {seg.items.map((item, j) => (
                <li key={j} className="pl-1">
                  {renderInline(item)}
                </li>
              ))}
            </ol>
          );
        }
        return (
          <p
            key={i}
            className="blog-body-p text-[17px] leading-[1.78] text-foreground/70 mb-5 last:mb-0"
          >
            {renderInline(seg.text)}
          </p>
        );
      })}
    </div>
  );
}
