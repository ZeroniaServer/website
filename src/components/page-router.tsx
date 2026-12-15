import { lazy, Suspense, type ComponentType } from "react";
import Seo from "./seo";
import NotFound from "./404";
import navData from "../data/navbar/navbar.json";
import { getGame, getTournament } from "../lib/games";
import HomePage from "../pages/home";
import GamePage from "../pages/game";
import MarkdownPreview from "../pages/markdown-preview";
import Roadmap, { getRoadmap } from "../pages/roadmap";
import Tournament from "./games/fossil-frights/tournaments/tournament";

const Packager = lazy(() => import("../pages/packager"));

const pages = new Map<string, { component: ComponentType; title: string; description?: string }>([
  ["markdown-preview", { component: MarkdownPreview, title: "Markdown Preview | Zeronia" }],
  ["packager", { component: Packager, title: "Packager | Zeronia", description: "Prepare Minecraft worlds and resource packs for distribution with the Zeronia Packager." }],
]);

const listedSlugs = new Set(
  navData.dropdown.flatMap((group) => group.items.map((item) => item.route.replace(/^\//, ""))),
);

export default function PageRouter({ slug }: { slug: string }) {
  const [, section, name] = window.location.pathname.split("/").filter(Boolean);
  const roadmapName = slug === "roadmap" ? section : undefined;
  const roadmap = roadmapName ? getRoadmap(roadmapName) : undefined;
  const tournament = section === "tournaments" ? getTournament(slug, name) : undefined;
  const page = pages.get(slug);
  const isUnknown =
    !page && !tournament && !roadmap && Boolean(slug) && !getGame(slug) && !listedSlugs.has(slug);
  const Page = page?.component;
  const metadata = page
    ? { title: page.title, path: `/${slug}`, description: page.description }
    : roadmap
      ? { title: `${roadmap.title} | Zeronia`, path: window.location.pathname }
      : tournament
        ? { title: `${tournament.title} | Zeronia`, path: window.location.pathname }
        : undefined;

  return (
    <>
      <Seo slug={slug} notFound={isUnknown} page={metadata} />
      {Page ? (
        <Suspense fallback={<main className="standalone-page"><p role="status">Loading...</p></main>}><Page /></Suspense>
      ) : roadmap ? (
        <Roadmap data={roadmap} />
      ) : tournament ? (
        <Tournament data={tournament} slug={slug} />
      ) : isUnknown ? (
        <NotFound slug={slug} />
      ) : slug ? (
        <GamePage slug={slug} />
      ) : (
        <HomePage />
      )}
    </>
  );
}
