"use client";

import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { marked, type Token } from "marked";

function renderTokens(tokens: Token[] = []): ReactNode {
  return tokens.map((token, index) => <Fragment key={index}>{renderToken(token)}</Fragment>);
}

function renderToken(token: Token): ReactNode {
  switch (token.type) {
    case "paragraph": return <p>{renderTokens(token.tokens)}</p>;
    case "text": return token.tokens ? renderTokens(token.tokens) : token.text;
    case "strong": return <strong>{renderTokens(token.tokens)}</strong>;
    case "em": return <em>{renderTokens(token.tokens)}</em>;
    case "del": return <del>{renderTokens(token.tokens)}</del>;
    case "codespan": return <code>{token.text}</code>;
    case "code": return <pre className="overflow-x-auto whitespace-pre-wrap"><code>{token.text}</code></pre>;
    case "heading": return <p className="font-semibold">{renderTokens(token.tokens)}</p>;
    case "blockquote": return <blockquote className="space-y-2 border-l-2 border-[var(--color-accent)]/40 pl-3 text-[var(--color-ink-2)]">{renderTokens(token.tokens)}</blockquote>;
    case "list": {
      const items = token.items.map((item: { tokens: Token[] }, index: number) => (
        <li key={index} className="space-y-2">{renderTokens(item.tokens)}</li>
      ));
      return token.ordered
        ? <ol start={typeof token.start === "number" ? token.start : undefined} className="list-decimal space-y-2 pl-5">{items}</ol>
        : <ul className="list-disc space-y-2 pl-5">{items}</ul>;
    }
    case "link": {
      const text = renderTokens(token.tokens);
      return /^\/(?!\/)[a-z0-9_/?&=%#.-]+$/i.test(token.href) || token.href === "/"
        ? <Link href={token.href} className="font-semibold text-[var(--color-accent)] underline underline-offset-2">{text}</Link>
        : text;
    }
    case "br": return <br />;
    case "hr": return <hr className="border-[var(--color-rule)]" />;
    case "space": return null;
    default: return token.raw;
  }
}

export function AssistantMarkdown({ content }: { content: string }) {
  return <div className="space-y-3 break-words leading-relaxed">{renderTokens(marked.lexer(content))}</div>;
}
