import { Fragment, useEffect, useState } from "react";
import navData from "../data/navbar/navbar.json";
import { type Pool } from "../components/navbar";
import Section, { DEEPSLATE, DEEPSLATE_LIGHT, Seam, fieldStyle } from "../components/sections/section";
import { SECTIONS } from "../components/sections/game/registry";
import Missing from "../components/sections/game/missing";
import { getGame } from "../lib/games";
import CustomMarkdown, { markdownToText } from "../components/custom-markdown";
import "../components/ui/game-page.css";
import "./game.css";

const NAMES: Record<string, string> = {};
for (const section of navData.dropdown)
  for (const item of section.items)
    NAMES[item.route.replace(/^\//, "")] = item.name;

const titleize = (slug: string) =>
  slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

export default function GamePage({ slug }: { slug: string }) {
  const game = getGame(slug);
  const [versionSearch, setVersionSearch] = useState<{ slug: string; query: string } | null>(null);

  useEffect(() => {
    document.title = game ? `${markdownToText(game.name)} | Zeronia` : "Zeronia";
  }, [game]);

  useEffect(() => {
    if (!game || !window.location.hash) return;
    let hash = window.location.hash.slice(1);
    try {
      hash = decodeURIComponent(hash);
    } catch {
      return;
    }
    const versionsIndex = game.sections.findIndex((section) => section.type === "versions");
    const versionsId = versionsIndex >= 0 ? `versions-${versionsIndex}` : undefined;
    const id = hash.toLowerCase() === "downloads" ? versionsId : hash;
    if (!id) return;
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }, [game]);

  if (!game) {
    const name = NAMES[slug] ?? titleize(slug);
    return (
      <main className="game-page" style={fieldStyle(DEEPSLATE)}>
        <h1 className="game-page__title">
          <CustomMarkdown text={name} inline />
        </h1>
        <p className="game-page__soon">Coming soon…</p>
      </main>
    );
  }
  const darkSections = new Set(["hero", "how-to-play", "additional-info", "ff-run-breakdown"]);
  const pools = game.sections.map((section, i) =>
    slug === "fossil-frights"
      ? (i % 2 === 0 ? DEEPSLATE : DEEPSLATE_LIGHT)
      : (darkSections.has(section.type) ? DEEPSLATE : DEEPSLATE_LIGHT),
  );
  const versionsIndex = game.sections.findIndex((s) => s.type === "versions");
  const versionsId = versionsIndex >= 0 ? `versions-${versionsIndex}` : undefined;

  return (
    <main className="game">
      {game.sections.map((s, i) => {
        const { type, background, title, ...props } = s;
        void background;
        const Cmp = SECTIONS[type];
        const ownsHeader = type === "hero" || type === "faq" || type === "versions" || type === "ff-run-breakdown";
        const extra =
          type === "hero"
            ? { versionsId }
            : type === "seasonal"
              ? { versionsId, onVersionSearch: (query: string) => setVersionSearch({ slug, query }) }
            : type === "versions"
              ? { title, searchRequest: versionSearch?.slug === slug ? versionSearch : null }
            : type === "faq" || type === "ff-run-breakdown"
              ? { title }
              : {};
        return (
          <Fragment key={`${type}-${i}`}>
            {i > 0 && <Seam above={pools[i - 1]} below={pools[i]} />}
            <Section
              id={`${type}-${i}`}
              pool={pools[i]}
              ore={game.ore}
              title={ownsHeader ? undefined : title}
              slug={slug}
              className={`game__section game__section--${type}`}
            >
              {Cmp ? (
                <Cmp slug={slug} gameName={game.name} {...props} {...extra} />
              ) : (
                <Missing type={type} />
              )}
            </Section>
          </Fragment>
        );
      })}
    </main>
  );
}
