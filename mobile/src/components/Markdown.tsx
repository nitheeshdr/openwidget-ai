import { Column, Surface, Text } from "@expo/ui/jetpack-compose";
import { Shapes } from "@expo/ui/jetpack-compose/modifiers";
import { clip, fillMaxWidth, padding, paddingAll } from "@expo/ui/jetpack-compose/modifiers";
import React from "react";

type Palette = { text: unknown; code: unknown; codeBg: unknown };

/** Inline markdown: **bold**, *italic* / _italic_, `code`, [label](url) → label. */
function inline(src: string, p: Palette): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let k = 0;
  for (const m of src.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) out.push(src.slice(last, i));
    const t = m[0];
    if (t.startsWith("**") || t.startsWith("__")) out.push(<Text key={k++} style={{ fontWeight: "700" }}>{inline(t.slice(2, -2), p)}</Text>);
    else if (t.startsWith("`")) out.push(<Text key={k++} style={{ fontFamily: "monospace", background: p.codeBg as never }} color={p.code as never}>{t.slice(1, -1)}</Text>);
    else if (t.startsWith("[")) out.push(<Text key={k++} style={{ textDecoration: "underline" }}>{t.slice(1, t.indexOf("]"))}</Text>);
    else out.push(<Text key={k++} style={{ fontStyle: "italic" }}>{inline(t.slice(1, -1), p)}</Text>);
    last = i + t.length;
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
}

/** A small markdown renderer for chat replies: headings, bullet and numbered lists, code blocks and inline styles. */
export function Markdown({ text, color, codeColor, codeBg }: { text: string; color: unknown; codeColor: unknown; codeBg: unknown }) {
  const p: Palette = { text: color, code: codeColor, codeBg };
  const lines = text.replace(/\r/g, "").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith("```")) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) body.push(lines[i++]);
      i++;
      blocks.push(
        <Surface key={key++} color={codeBg as never} modifiers={[fillMaxWidth(), clip(Shapes.RoundedCorner({ topStart: 12, topEnd: 12, bottomStart: 12, bottomEnd: 12 }))]}>
          <Text color={codeColor as never} style={{ fontFamily: "monospace", fontSize: 13 }} modifiers={[paddingAll(10)]}>{body.join("\n")}</Text>
        </Surface>,
      );
      continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      blocks.push(<Text key={key++} color={color as never} style={{ typography: h[1].length <= 2 ? "titleMedium" : "titleSmall", fontWeight: "700" }}>{inline(h[2], p)}</Text>);
    } else if (/^\s*[-*•]\s+/.test(line)) {
      const indent = line.match(/^\s*/)![0].length >= 2 ? 16 : 0;
      blocks.push(<Text key={key++} color={color as never} modifiers={[padding(indent + 4, 0, 0, 0)]}>{["•  ", ...inline(line.replace(/^\s*[-*•]\s+/, ""), p)]}</Text>);
    } else if (/^\s*\d+[.)]\s+/.test(line)) {
      const n = /^\s*(\d+)[.)]\s+/.exec(line)![1];
      blocks.push(<Text key={key++} color={color as never} modifiers={[padding(4, 0, 0, 0)]}>{[`${n}.  `, ...inline(line.replace(/^\s*\d+[.)]\s+/, ""), p)]}</Text>);
    } else if (line.trim() === "") {
      // paragraph gap comes from the column spacing
    } else if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      // horizontal rule: skip
    } else {
      blocks.push(<Text key={key++} color={color as never}>{inline(line, p)}</Text>);
    }
    i++;
  }
  return <Column verticalArrangement={{ spacedBy: 6 }}>{blocks}</Column>;
}
