import Link from "next/link";

import {
  parseMarkdown,
  type CaseLinkIndex,
  type MarkdownBlock,
  type MarkdownInline,
} from "@/wiki/markdown";
import { isDriveUrl } from "@/wiki/media";
import { isSafeHttpUrl } from "@/wiki/safe-url";
import { caseHref } from "@/wiki/url";

function isInlineImageSrc(src: string): boolean {
  return isSafeHttpUrl(src) || (src.startsWith("/") && !src.startsWith("//"));
}

function Inline({ nodes }: { nodes: MarkdownInline[] }) {
  return nodes.map((node, index) => {
    const key = `${node.type}-${index}`;
    switch (node.type) {
      case "text":
        return <span key={key}>{node.value}</span>;
      case "strong":
        return (
          <strong key={key}>
            <Inline nodes={node.children} />
          </strong>
        );
      case "em":
        return (
          <em key={key}>
            <Inline nodes={node.children} />
          </em>
        );
      case "code":
        return (
          <code key={key} className="rounded-md bg-muted px-1 py-0.5 text-[0.9em]">
            {node.value}
          </code>
        );
      case "link": {
        const external = /^https?:\/\//i.test(node.href);
        return (
          <a
            key={key}
            href={node.href}
            className="text-primary underline-offset-4 hover:underline"
            rel={external ? "noopener noreferrer" : undefined}
            target={external ? "_blank" : undefined}
          >
            <Inline nodes={node.children} />
          </a>
        );
      }
      case "caseLink":
        return (
          <Link
            key={key}
            href={caseHref(node.slug)}
            className="text-primary underline-offset-4 hover:underline"
          >
            <Inline nodes={node.children} />
          </Link>
        );
      case "image": {
        if (isDriveUrl(node.src) && isSafeHttpUrl(node.src)) {
          return (
            <a
              key={key}
              href={node.src}
              className="text-primary underline-offset-4 hover:underline"
              rel="noopener noreferrer"
              target="_blank"
            >
              {node.alt || node.src}
            </a>
          );
        }
        if (!isInlineImageSrc(node.src)) {
          return node.alt === "" ? null : <span key={key}>{node.alt}</span>;
        }
        return (
          // Markdown images stay as plain img tags, matching case media.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={key}
            src={node.src}
            alt={node.alt}
            className="h-auto max-w-full rounded-xl"
          />
        );
      }
    }
  });
}

function Block({ block }: { block: MarkdownBlock }) {
  switch (block.type) {
    case "heading": {
      const Tag = `h${block.level}` as const;
      return (
        <Tag className="font-heading font-semibold tracking-tight">
          <Inline nodes={block.children} />
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p className="leading-7">
          <Inline nodes={block.children} />
        </p>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag className={block.ordered ? "list-decimal pl-5" : "list-disc pl-5"}>
          {block.items.map((item, index) => (
            <li key={index} className="leading-7">
              <Inline nodes={item} />
            </li>
          ))}
        </Tag>
      );
    }
    case "table":
      return (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
            <thead>
              <tr>
                {block.headers.map((cell, index) => (
                  <th key={index} className="border-b border-border px-2 py-2 font-medium">
                    <Inline nodes={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="border-b border-border/60 px-2 py-2 align-top">
                      <Inline nodes={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "quote":
      return (
        <blockquote className="border-l-2 border-border pl-4 text-muted-foreground">
          <Inline nodes={block.children} />
        </blockquote>
      );
    case "hr":
      return <hr className="border-border" />;
  }
}

export function MarkdownBody({
  markdown,
  index,
}: {
  markdown: string;
  index: CaseLinkIndex;
}) {
  const blocks = parseMarkdown(markdown, index);
  return (
    <div className="flex flex-col gap-4">
      {blocks.map((block, position) => (
        <Block key={position} block={block} />
      ))}
    </div>
  );
}
