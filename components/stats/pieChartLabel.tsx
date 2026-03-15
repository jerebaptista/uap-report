/**
 * Label para gráficos de pizza. Quebra o texto em várias linhas quando
 * ultrapassa a largura máxima (aproximada por caracteres por linha).
 */
const LABEL_FONT_SIZE = 12;
const LABEL_OFFSET_PX = 14;
const LINE_HEIGHT = 1.2;
/** Largura máxima em px; usamos ~6px por caractere para aproximar. */
const MAX_LABEL_WIDTH_PX = 60;
const MAX_CHARS_PER_LINE = Math.max(6, Math.floor(MAX_LABEL_WIDTH_PX / 6));

/** Agrupa palavras em linhas que não ultrapassam maxChars (quebra por espaço). */
function wrapLabel(name: string, maxChars: number): string[] {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  if (words.length === 1) return [name.trim()];

  const lines: string[] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const word of words) {
    const need = currentLen + (current.length > 0 ? 1 : 0) + word.length;
    if (need > maxChars && current.length > 0) {
      lines.push(current.join(" "));
      current = [word];
      currentLen = word.length;
    } else {
      current.push(word);
      currentLen = need;
    }
  }
  if (current.length > 0) lines.push(current.join(" "));
  return lines;
}

export function renderPieLabel(props: {
  name: string;
  x: number;
  y: number;
  cx: number;
  cy: number;
  outerRadius: number;
}) {
  const { name, x, y, cx, cy, outerRadius } = props;
  const dx = x - cx;
  const dy = y - cy;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const r = outerRadius + LABEL_OFFSET_PX;
  const labelX = cx + (dx / len) * r;
  const labelY = cy + (dy / len) * r;
  const textAnchor = labelX >= cx ? "start" : "end";
  const style = { fill: "hsl(var(--foreground))", fontSize: LABEL_FONT_SIZE };

  const lines = wrapLabel(name, MAX_CHARS_PER_LINE);

  if (lines.length <= 1) {
    return (
      <text x={labelX} y={labelY} textAnchor={textAnchor} dominantBaseline="middle" style={style}>
        {name}
      </text>
    );
  }

  const lineHeightPx = LABEL_FONT_SIZE * LINE_HEIGHT;
  const startY = labelY - ((lines.length - 1) / 2) * lineHeightPx;

  return (
    <text x={labelX} y={startY} textAnchor={textAnchor} style={style}>
      {lines.map((line, i) => (
        <tspan key={i} x={labelX} dy={i === 0 ? 0 : lineHeightPx}>
          {line}
        </tspan>
      ))}
    </text>
  );
}
