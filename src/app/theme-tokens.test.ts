import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

function readTokens(selector: string) {
  const start = css.indexOf(`\n${selector} {`);
  const block = css.slice(start, css.indexOf("\n}", start));
  return new Map(
    [...block.matchAll(/^\s*--([\w-]+):\s*(.+);$/gm)].map((match) => [
      match[1],
      match[2],
    ]),
  );
}

function toRgb(value: string): [number, number, number] {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const hsl = value.match(/^hsl\((\d+) (\d+)% (\d+)%\)$/);
  if (!hsl) throw new Error(`Unsupported color: ${value}`);
  const h = Number(hsl[1]);
  const s = Number(hsl[2]) / 100;
  const l = Number(hsl[3]) / 100;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(
      255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))),
    );
  };
  return [channel(0), channel(8), channel(4)];
}

function luminance(rgb: [number, number, number]) {
  const [r, g, b] = rgb.map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string) {
  const a = luminance(toRgb(foreground));
  const b = luminance(toRgb(background));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const light = readTokens(":root");
const dark = readTokens(".dark");

const textPairs = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["muted-foreground", "background"],
  ["muted-foreground", "muted"],
  ["muted-foreground", "card"],
  ["primary", "background"],
  ["primary", "card"],
  ["destructive", "background"],
  ["sand-foreground", "sand"],
] as const;

describe("pastel zen theme tokens", () => {
  it("defines the same tokens in light and dark", () => {
    const themed = (tokens: Map<string, string>) =>
      [...tokens.keys()].filter((name) => name !== "radius").sort();
    expect(themed(dark)).toEqual(themed(light));
  });

  it("covers chart-1 to chart-8", () => {
    for (let i = 1; i <= 8; i++) {
      expect(light.has(`chart-${i}`)).toBe(true);
      expect(dark.has(`chart-${i}`)).toBe(true);
    }
  });

  it("defines brand in light and dark for the globe accent", () => {
    expect(light.get("brand")).toBe("hsl(154 32% 36%)");
    expect(dark.get("brand")).toBe("hsl(156 38% 64%)");
  });

  it("covers the five mesh levels in light and dark", () => {
    for (let i = 0; i <= 4; i++) {
      expect(light.has(`mesh-${i}`)).toBe(true);
      expect(dark.has(`mesh-${i}`)).toBe(true);
    }
  });

  it.each([
    ["light", light],
    ["dark", dark],
  ])("keeps WCAG AA text contrast in %s mode", (_mode, tokens) => {
    for (const [foreground, background] of textPairs) {
      const ratio = contrast(tokens.get(foreground)!, tokens.get(background)!);
      expect(
        ratio,
        `${foreground} on ${background} = ${ratio.toFixed(2)}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("uses the paper and slate surfaces from the design plan", () => {
    expect(light.get("background")).toBe("#faf9f6");
    expect(dark.get("background")).toBe("#0f1419");
    expect(dark.get("card")).toBe("#171e26");
  });
});
