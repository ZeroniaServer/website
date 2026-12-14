import { useEffect, useState } from "react";
import { getTournament, resolveSlug } from "./games";

function rawSlug(): string {
  const segment = window.location.pathname.split("/").filter(Boolean)[0] ?? "";
  return decodeURIComponent(segment);
}

export function currentSlug(): string {
  return resolveSlug(rawSlug());
}

function runPathSuffix(): string {
  const [, run] = window.location.pathname.split("/").filter(Boolean);
  return run?.startsWith("run=") ? `/${run}` : "";
}

function normalizePath(): void {
  const canonical = currentSlug();
  const segments = window.location.pathname.toLowerCase().split("/").filter(Boolean);
  if (segments[0] === "roadmap" && segments.length === 2) return;
  const tournament = segments.length === 3 && segments[1] === "tournaments" && getTournament(canonical, segments[2]);
  const path = tournament ? `/${canonical}/tournaments/${segments[2]}` : canonical ? `/${canonical}${runPathSuffix()}` : "/";
  if (window.location.pathname !== path)
    window.history.replaceState(null, "", `${path}${window.location.search}${window.location.hash}`);
}

normalizePath();

export function useRoute(): string {
  const [, setPath] = useState(() => window.location.pathname);
  useEffect(() => {
    const onChange = () => {
      normalizePath();
      setPath(window.location.pathname);
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", onChange);
    return () => window.removeEventListener("popstate", onChange);
  }, []);
  return currentSlug();
}

export function goToPage(route: string) {
  const slug = resolveSlug(route.replace(/^\//, ""));
  const path = slug ? `/${slug}` : "/";
  if (window.location.pathname === path) return;
  window.location.href = path;
}

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  sessionStorage.setItem("pendingScroll", id);
  window.location.href = "/";
}

export function consumePendingScroll() {
  const id = sessionStorage.getItem("pendingScroll");
  if (!id) return;
  sessionStorage.removeItem("pendingScroll");
  requestAnimationFrame(() =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }),
  );
}
