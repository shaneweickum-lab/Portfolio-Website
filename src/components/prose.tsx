import { Fragment, type ReactNode } from "react";
import { CardFace } from "@/components/studio/card-visual";
import { DECK_BY_KEY } from "@/data/tarot-deck";

/**
 * Minimal, dependency-free renderer for the lightweight markdown we store in
 * the database (lessons, grimoire entries). Everything is rendered as React
 * elements — never as raw HTML — so stored content can't inject markup.
 *
 * Supported: `## h2`, `### h3`, paragraphs, `- ` bullet lists, `1. ` numbered
 * lists, `> ` quotes, `---` rule, **bold**, *italic*, and [text](https://url).
 * A line holding only `{{card:wands-1}}` (or `major-0`) shows that card's artwork as an example.
 */

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  let last = 0;
  let i = 0;
  for (const match of text.matchAll(pattern)) {
    const idx = match.index ?? 0;
    if (idx > last) out.push(text.slice(last, idx));
    const token = match[0];
    const key = `${keyBase}-${i++}`;
    if (token.startsWith("**")) {
      out.push(<strong key={key} className="font-semibold text-foreground">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("*")) {
      out.push(<em key={key}>{token.slice(1, -1)}</em>);
    } else {
      const m = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(token);
      if (m) {
        out.push(
          <a key={key} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-signal underline underline-offset-4 hover:text-bright">
            {m[1]}
          </a>
        );
      } else {
        out.push(token);
      }
    }
    last = idx + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Prose({ content, className = "" }: { content: string; className?: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let n = 0;
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let quote: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    const key = `p${n++}`;
    blocks.push(
      <p key={key} className="leading-relaxed text-muted">
        {inline(paragraph.join(" "), key)}
      </p>
    );
    paragraph = [];
  };
  const flushList = () => {
    if (!list) return;
    const key = `l${n++}`;
    const items = list.items.map((item, idx) => (
      <li key={idx} className="pl-1">{inline(item, `${key}-${idx}`)}</li>
    ));
    blocks.push(
      list.ordered ? (
        <ol key={key} className="list-decimal space-y-2 pl-6 text-muted marker:text-signal">{items}</ol>
      ) : (
        <ul key={key} className="list-disc space-y-2 pl-6 text-muted marker:text-signal">{items}</ul>
      )
    );
    list = null;
  };
  const flushQuote = () => {
    if (!quote.length) return;
    const key = `q${n++}`;
    blocks.push(
      <blockquote key={key} className="border-l-2 border-signal/50 pl-5 font-display text-xl italic leading-relaxed text-foreground/90">
        {inline(quote.join(" "), key)}
      </blockquote>
    );
    quote = [];
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushAll();
      continue;
    }
    let m: RegExpExecArray | null;
    if ((m = /^\{\{card:([a-z]+-\d{1,2})\}\}$/.exec(line.trim()))) {
      flushAll();
      const name = DECK_BY_KEY[m[1]]?.name;
      if (name) {
        blocks.push(
          <figure key={`c${n++}`} className="mx-auto w-40 sm:w-48">
            <div className="aspect-[2/3] w-full text-[1.15rem]"><CardFace cardKey={m[1]} /></div>
          </figure>
        );
      }
    } else if ((m = /^###\s+(.*)$/.exec(line))) {
      flushAll();
      blocks.push(<h3 key={`h${n++}`} className="pt-2 font-display text-xl font-semibold text-foreground">{m[1]}</h3>);
    } else if ((m = /^##\s+(.*)$/.exec(line))) {
      flushAll();
      blocks.push(<h2 key={`h${n++}`} className="pt-4 font-display text-2xl font-semibold text-gilded">{m[1]}</h2>);
    } else if (/^---+$/.test(line.trim())) {
      flushAll();
      blocks.push(<hr key={`r${n++}`} className="divider-ornate" />);
    } else if ((m = /^[-*]\s+(.*)$/.exec(line))) {
      flushParagraph();
      flushQuote();
      if (!list || list.ordered) {
        flushList();
        list = { ordered: false, items: [] };
      }
      list.items.push(m[1]);
    } else if ((m = /^\d+[.)]\s+(.*)$/.exec(line))) {
      flushParagraph();
      flushQuote();
      if (!list || !list.ordered) {
        flushList();
        list = { ordered: true, items: [] };
      }
      list.items.push(m[1]);
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      flushParagraph();
      flushList();
      quote.push(m[1]);
    } else {
      flushList();
      flushQuote();
      paragraph.push(line.trim());
    }
  }
  flushAll();

  return (
    <div className={`space-y-5 ${className}`}>
      {blocks.map((b, i) => (
        <Fragment key={i}>{b}</Fragment>
      ))}
    </div>
  );
}
