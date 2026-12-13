import { Fragment, type ReactNode } from "react";
import { gameAsset } from "../lib/games";
import McmetaImg from "./ui/mcmeta-img";
import PlayerHead from "./ui/player-head";
import "./custom-markdown.css";

// Bold: **text** or __text__
// Italic: *text* or _text_
// Underline: ++text++
// Strikethrough: ~~text~~
// Code: `text`
// Link: [label](https://example.com)
// Image: ![alt](images/example.png)
// Head/skull: [head: Player] or [skull: Player]
// Game icon: [icon: icons/example.png]

const TOKEN_RE = new RegExp(
  [
    /`[^`]+`/.source, // Code
    /!\[[^\]]*\]\([^)]+\)/.source, // Image
    /\[(?:head|skull):\s*[^\]]+\]/.source, // Head
    /\[icon:\s*[^\]]+\]/.source, // Icon
    /\[[^\]]+\]\([^)]+\)/.source, // Link
    /\*\*[^*\n]+\*\*|__[^_\n]+__/.source, // Bold
    /\+\+[^+\n]+\+\+/.source, // Underline
    /~~[^~\n]+~~/.source, // Strikethrough
    /(?<!\w)\*[^*\n]+\*(?!\w)|(?<!\w)_[^_\n]+_(?!\w)/.source, // Italic
    /https?:\/\/[^\s<]+/.source, // URL
  ].join("|"),
  "gi",
);

const EXTERNAL_RE = /^https?:\/\//i;
const SAFE_RELATIVE_RE = /^(?:\/(?!\/)|#|\.{0,2}\/|[^/:?#]+(?:\/|$))/;
const FORMAT_MARKERS: Record<string, "del" | "strong" | "u" | "em"> = {
  "~~": "del",
  "**": "strong",
  __: "strong",
  "++": "u",
  "*": "em",
  _: "em",
};

function safeTarget(value: string): string | null {
  const target = value.trim();
  if (EXTERNAL_RE.test(target) || /^mailto:/i.test(target) || SAFE_RELATIVE_RE.test(target))
    return target;
  return null;
}

function trimUrlPunctuation(value: string): [string, string] {
  const match = value.match(/^(.*?)([.,!?;:]*)$/);
  return [match?.[1] ?? value, match?.[2] ?? ""];
}

type AssetResolver = (path: string) => string;

function imageSource(source: string, slug?: string, resolveAsset?: AssetResolver): string {
  const safe = safeTarget(source);
  if (!safe) return "";
  if (/^mailto:/i.test(safe) || safe.startsWith("#")) return "";
  if (EXTERNAL_RE.test(safe) || safe.startsWith("/")) return safe;
  if (resolveAsset) return resolveAsset(safe) || safe;
  return slug ? gameAsset(slug, safe) || safe : safe;
}

function linkNode(
  label: string,
  href: string,
  key: string,
  slug?: string,
  parseLabel = true,
  resolveAsset?: AssetResolver,
): ReactNode {
  const safe = safeTarget(href);
  if (!safe) return `[${label}](${href})`;
  const external = EXTERNAL_RE.test(safe);
  return (
    <a
      key={key}
      className="custom-markdown__link"
      href={safe}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
    >
      {parseLabel ? parseInline(label, slug, `${key}-label`, resolveAsset) : label}
    </a>
  );
}

function tokenNode(
  token: string,
  slug: string | undefined,
  key: string,
  resolveAsset?: AssetResolver,
): ReactNode {
  const image = token.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
  if (image) {
    const src = imageSource(image[2], slug, resolveAsset);
    return src ? (
      <McmetaImg
        key={key}
        className="custom-markdown__image"
        src={src}
        alt={image[1]}
        loading="lazy"
      />
    ) : (
      token
    );
  }

  const head = token.match(/^\[(?:head|skull):\s*([^\]]+)\]$/i);
  if (head) {
    const player = head[1].trim();
    return (
      <PlayerHead
        key={key}
        className="custom-markdown__head"
        name={player}
        resolution={32}
        alt={player}
        title={player}
        width={24}
        height={24}
        loading="lazy"
      />
    );
  }

  const icon = token.match(/^\[icon:\s*([^\]]+)\]$/i);
  if (icon) {
    const src = imageSource(icon[1], slug, resolveAsset);
    return src ? <McmetaImg key={key} className="custom-markdown__icon" src={src} alt="" /> : token;
  }

  const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  if (link) return linkNode(link[1], link[2], key, slug, true, resolveAsset);

  if (token.startsWith("`")) return <code key={key}>{token.slice(1, -1)}</code>;

  const marker = FORMAT_MARKERS[token.slice(0, 2)] ? token.slice(0, 2) : token[0];
  const Tag = FORMAT_MARKERS[marker];
  if (Tag)
    return (
      <Tag key={key} className="custom-markdown__format">
        {parseInline(
          token.slice(marker.length, -marker.length),
          slug,
          `${key}-${Tag}`,
          resolveAsset,
        )}
      </Tag>
    );

  if (EXTERNAL_RE.test(token)) {
    const [href, punctuation] = trimUrlPunctuation(token);
    return (
      <Fragment key={key}>
        {linkNode(href, href, `${key}-url`, slug, false, resolveAsset)}
        {punctuation}
      </Fragment>
    );
  }

  return token;
}

export function parseInline(
  text: string,
  slug?: string,
  keyPrefix = "md",
  resolveAsset?: AssetResolver,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe = new RegExp(TOKEN_RE.source, TOKEN_RE.flags);
  let last = 0;
  let index = 0;

  for (let match = tokenRe.exec(text); match; match = tokenRe.exec(text)) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    nodes.push(tokenNode(match[0], slug, `${keyPrefix}-${index++}`, resolveAsset));
    last = match.index + match[0].length;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function markdownToText(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[(?:head|skull):\s*([^\]]+)\]/gi, "$1")
    .replace(/\[icon:\s*[^\]]+\]/gi, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/(\*\*|__|\+\+|~~)(.*?)\1/g, "$2")
    .replace(/([*_])([^*_\n]+)\1/g, "$2");
}

function renderBlocks(text: string, slug?: string, resolveAsset?: AssetResolver): ReactNode[] {
  const lines = text.replace(/\r/g, "").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  const inline = (value: string, key: string) => parseInline(value, slug, key, resolveAsset);

  while (i < lines.length) {
    if (!lines[i].trim()) {
      i++;
      continue;
    }
    if (/^ {0,3}>/.test(lines[i])) {
      const quote: string[] = [];
      while (i < lines.length && /^ {0,3}>/.test(lines[i]))
        quote.push(lines[i++].replace(/^ {0,3}> ?/, ""));
      blocks.push(
        <blockquote key={`quote-${i}`}>
          {renderBlocks(quote.join("\n"), slug, resolveAsset)}
        </blockquote>,
      );
      continue;
    }
    const fence = lines[i].match(/^\s*```\w*\s*$/);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) code.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push(
        <pre key={`code-${i}`}>
          <code>{code.join("\n")}</code>
        </pre>,
      );
      continue;
    }
    const heading = lines[i].match(/^\s*(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const Tag = `h${heading[1].length}` as keyof JSX.IntrinsicElements;
      blocks.push(<Tag key={`heading-${i}`}>{inline(heading[2], `heading-${i}`)}</Tag>);
      i++;
      continue;
    }
    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(lines[i])) {
      blocks.push(<hr key={`hr-${i++}`} />);
      continue;
    }
    const list = lines[i].match(/^(\s*)([-*+] |\d+\. )(.*)$/);
    if (list) {
      const indent = list[1].length;
      const ordered = /^\d/.test(list[2]);
      const items: ReactNode[] = [];
      while (i < lines.length) {
        const item = lines[i].match(/^(\s*)([-*+] |\d+\. )(.*)$/);
        if (!item || item[1].length !== indent || /^\d/.test(item[2]) !== ordered) break;
        items.push(<li key={i}>{inline(item[3], `list-${i}`)}</li>);
        i++;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(
        <List key={`list-${i}`} style={indent ? { marginLeft: `${1.5 + indent / 2}em` } : undefined}>
          {items}
        </List>,
      );
      continue;
    }
    if (/^\s{2,}\S/.test(lines[i])) {
      const quote: string[] = [];
      while (i < lines.length && /^\s{2,}\S/.test(lines[i]))
        quote.push(lines[i++].replace(/^\s{2}/, ""));
      blocks.push(
        <blockquote key={`quote-${i}`}>
          {quote.map((line, n) => (
            <p key={n}>{inline(line, `quote-${i}-${n}`)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }
    const paragraph: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^\s*(?:#{1,6}\s|```|[-*+] |\d+\. )/.test(lines[i]) &&
      !/^ {0,3}>/.test(lines[i])
    )
      paragraph.push(lines[i++].trim());
    blocks.push(
      <p key={`paragraph-${i}`}>
        {paragraph.map((line, n) => (
          <Fragment key={n}>
            {n > 0 && " "}
            {inline(line, `paragraph-${i}-${n}`)}
          </Fragment>
        ))}
      </p>,
    );
  }
  return blocks;
}

export default function CustomMarkdown({
  text,
  slug,
  inline = false,
  className,
  resolveAsset,
}: {
  text: string;
  slug?: string;
  inline?: boolean;
  className?: string;
  resolveAsset?: AssetResolver;
}) {
  if (!text) return null;
  if (inline) return <>{parseInline(text, slug, "inline", resolveAsset)}</>;

  return (
    <div className={["custom-markdown", className].filter(Boolean).join(" ")}>
      {renderBlocks(text, slug, resolveAsset)}
    </div>
  );
}
