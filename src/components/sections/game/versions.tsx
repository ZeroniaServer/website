import { useEffect, useMemo, useState, type CSSProperties } from "react";
import JSZip from "jszip";
import CustomMarkdown from "../../custom-markdown";
import DropdownMenu from "../../ui/dropdown-menu";
import Checkbox from "../../ui/checkbox";
import { Button, ButtonLink, DisabledButton } from "../../ui/button";
import SearchInput from "../../ui/search-input";
import Modal from "../../ui/modal";
import Pagination from "../../ui/pagination";
import { frameStyle } from "../frame";
import { useMediaQuery } from "../../../lib/use-media-query";
import sortUpUrl from "../../../assets/sprites/sort_up.png";
import sortDownUrl from "../../../assets/sprites/sort_down.png";
import unsortedUrl from "../../../assets/sprites/unsorted.png";
import downloadUrl from "../../../assets/sprites/download.png";
import "./versions.css";

interface VersionEntry {
  version: string;
  mcVersions: string[];
  changelog?: string;
  pinned?: boolean;
  files: Record<string, string>;
}

const PAGE_SIZE = 10;
const TYPE_ORDER = ["world", "resourcepack", "datapack", "plugin"];
const TYPE_LABELS: Record<string, string> = {
  datapack: "Datapack",
  resourcepack: "Resource Pack",
  world: "World",
  plugin: "Plugin",
};

const typeLabel = (t: string) => TYPE_LABELS[t] ?? t.charAt(0).toUpperCase() + t.slice(1);

const compareVersions = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });

function sortedMc(list: string[]) {
  return [...list].sort(compareVersions);
}

function mcRange(list: string[]) {
  if (list.length === 0) return "";
  const sorted = sortedMc(list);
  return sorted.length === 1 ? sorted[0] : `${sorted[0]} - ${sorted[sorted.length - 1]}`;
}

function fileName(url: string) {
  try {
    return decodeURIComponent(new URL(url).pathname.split("/").pop() || "download.zip");
  } catch {
    return url.split("/").pop() || "download.zip";
  }
}

function saveBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function openAll(urls: string[]) {
  for (const url of urls) {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noreferrer";
    a.click();
  }
}

export default function Versions({
  title,
  slug,
  versions = [],
  searchRequest,
}: {
  title?: string;
  slug?: string;
  versions?: VersionEntry[];
  searchRequest?: { query: string } | null;
}) {
  const isMobile = useMediaQuery("(max-width: 40rem)");
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [hiddenTypes, setHiddenTypes] = useState<Set<string>>(new Set());
  const [showArchived, setShowArchived] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [bundling, setBundling] = useState<Set<string>>(new Set());
  const [release, setRelease] = useState<{
    url: string;
    title: string;
    body: string;
    loading: boolean;
    error: boolean;
  } | null>(null);

  const openRelease = async (url: string) => {
    const match = url.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/releases\/tag\/([^/?#]+)/i);
    if (!match) return;
    const [, owner, repo, encodedTag] = match;
    const tag = decodeURIComponent(encodedTag);
    setRelease({ url, title: tag, body: "", loading: true, error: false });
    try {
      const response = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases/tags/${encodeURIComponent(tag)}`,
      );
      if (!response.ok) throw new Error("Release unavailable");
      const data = await response.json();
      setRelease((current) =>
        current?.url === url
          ? {
              ...current,
              title: data.name || tag,
              body: data.body || "No release notes were provided.",
              loading: false,
            }
          : current,
      );
    } catch {
      setRelease((current) =>
        current?.url === url ? { ...current, loading: false, error: true } : current,
      );
    }
  };

  useEffect(() => {
    if (!searchRequest) return;
    setQuery(searchRequest.query);
    setShowArchived(true);
    setHiddenTypes(new Set());
    setSort({ key: "version", dir: -1 });
    setPage(0);
  }, [searchRequest]);

  const fileTypes = useMemo(() => {
    const found = new Set<string>();
    for (const v of versions) for (const t of Object.keys(v.files ?? {})) found.add(t);
    return [...found].sort((a, b) => {
      const ia = TYPE_ORDER.indexOf(a);
      const ib = TYPE_ORDER.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
  }, [versions]);

  const visibleTypes = fileTypes.filter((t) => !hiddenTypes.has(t));

  const latestVersion = useMemo(
    () =>
      versions.length === 0
        ? null
        : versions.reduce(
            (latest, v) => (compareVersions(v.version, latest) > 0 ? v.version : latest),
            versions[0].version,
          ),
    [versions],
  );

  const latestForMinecraft = useMemo(() => {
    const latest = new Map<string, string>();
    for (const v of versions) {
      if (Object.keys(v.files ?? {}).length === 0) continue;
      for (const mcVersion of v.mcVersions) {
        const current = latest.get(mcVersion);
        if (!current || compareVersions(v.version, current) > 0) {
          latest.set(mcVersion, v.version);
        }
      }
    }
    return latest;
  }, [versions]);

  const isLatestForMinecraft = (version: VersionEntry) =>
    version.mcVersions.some((mcVersion) => latestForMinecraft.get(mcVersion) === version.version);

  const isShortlisted = (version: VersionEntry) =>
    Boolean(version.pinned) || isLatestForMinecraft(version);

  const archivedCount = versions.filter((v) => !isShortlisted(v)).length;

  const rows = useMemo(() => {
    const q = query.toLowerCase();
    const out = versions.filter(
      (v) =>
        (showArchived || isShortlisted(v)) &&
        (!q ||
          v.version.toLowerCase().includes(q) ||
          v.mcVersions.some((mc) => mc.toLowerCase().includes(q)) ||
          mcRange(v.mcVersions).toLowerCase().includes(q)),
    );
    if (!sort) return out;
    const { key, dir } = sort;
    return [...out].sort((a, b) => {
      if (key === "version") return dir * compareVersions(a.version, b.version);
      const ma = sortedMc(a.mcVersions).pop() ?? "";
      const mb = sortedMc(b.mcVersions).pop() ?? "";
      return dir * compareVersions(ma, mb);
    });
  }, [versions, sort, query, showArchived, latestForMinecraft]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  const toggleSort = (key: string) => {
    setSort((s) => (s?.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : null));
    setPage(0);
  };

  const toggleType = (t: string) =>
    setHiddenTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });

  const availableUrls = (v: VersionEntry) =>
    fileTypes.map((t) => v.files?.[t]).filter((u): u is string => Boolean(u));

  async function downloadBundle(v: VersionEntry) {
    const urls = availableUrls(v);
    if (urls.length === 0 || bundling.has(v.version)) return;
    setBundling((prev) => new Set(prev).add(v.version));
    try {
      const zip = new JSZip();
      await Promise.all(
        urls.map(async (url) => {
          const res = await fetch(url);
          if (!res.ok) throw new Error(`${res.status} for ${url}`);
          zip.file(fileName(url), await res.blob());
        }),
      );
      const blob = await zip.generateAsync({ type: "blob" });
      saveBlob(blob, `${slug ?? "download"}-v${v.version}-all.zip`);
    } catch {
      openAll(urls);
    } finally {
      setBundling((prev) => {
        const next = new Set(prev);
        next.delete(v.version);
        return next;
      });
    }
  }

  const sortArrow = (key: string) => (
    <img
      className="versions__sort"
      src={sort?.key !== key ? unsortedUrl : sort.dir === 1 ? sortUpUrl : sortDownUrl}
      alt={sort?.key !== key ? "unsorted" : sort.dir === 1 ? "ascending" : "descending"}
    />
  );

  const dlIcon = <img className="versions__dl-icon" src={downloadUrl} alt="" />;

  const dlButton = (url: string | undefined, label = "Download", isLatest = true) =>
    url ? (
      <ButtonLink
        className={`versions__dl ${isLatest ? "versions__dl--available" : "versions__dl--archived"}`}
        href={url}
        target="_blank"
        rel="noreferrer"
      >
        {dlIcon}
        {label}
      </ButtonLink>
    ) : (
      <DisabledButton className="versions__dl">
        {dlIcon}
        {label}
      </DisabledButton>
    );

  const heading = (
    <h2 className="section__title">
      <CustomMarkdown text={isMobile ? "Download" : title || ""} slug={slug} inline />
    </h2>
  );

  if (versions.length === 0)
    return (
      <>
        {heading}
        <p className="versions__empty">No versions listed yet.</p>
      </>
    );

  if (isMobile) {
    const latest = versions.find((v) => v.version === latestVersion) ?? versions[0];
    return (
      <>
        {heading}
        <div className="versions versions--mobile">
          <p className="versions__mobile-label">Download Latest Release ({latest.version})</p>
          {fileTypes
            .filter((t) => latest.files?.[t])
            .map((t) => (
              <ButtonLink
                key={t}
                className="versions__dl versions__dl--available"
                href={latest.files[t]}
                target="_blank"
                rel="noreferrer"
              >
                <img className="versions__dl-icon" src={downloadUrl} alt="" />
                {typeLabel(t)}
              </ButtonLink>
            ))}
          <p className="versions__mobile-note">For all releases, please view on desktop.</p>
        </div>
      </>
    );
  }

  const gridStyle = {
    ...frameStyle(),
    "--versions-cols": `1.1fr 0.9fr repeat(${visibleTypes.length}, 1.1fr) 5rem`,
  } as CSSProperties;

  return (
    <>
      {heading}
      <div className="versions">
        <div className="versions__controls">
          <SearchInput
            className="versions__search"
            aria-label="Search versions"
            placeholder="Search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
          <DropdownMenu
            classPrefix="versions"
            label={
              hiddenTypes.size === 0
                ? "All types"
                : `${visibleTypes.length}/${fileTypes.length} types`
            }
          >
            {fileTypes.map((t) => (
              <Checkbox
                key={t}
                className="ui-filter__option versions__filter-option"
                checked={!hiddenTypes.has(t)}
                onChange={() => toggleType(t)}
              >
                {typeLabel(t)}
              </Checkbox>
            ))}
          </DropdownMenu>
          {archivedCount > 0 && (
            <Checkbox
              className="ui-filter__option versions__filter-option versions__archive-option"
              checked={showArchived}
              onChange={(event) => {
                setShowArchived(event.target.checked);
                setPage(0);
              }}
            >
              Show Archives
            </Checkbox>
          )}
        </div>
        {visibleTypes.length === 0 ? (
          <p className="versions__empty">
            Please select a file type to show the available versions
          </p>
        ) : (
          <div className="versions__table pixel-frame" style={gridStyle}>
            <div className="versions__row versions__row--head">
              <button className="versions__head" onClick={() => toggleSort("mcVersion")}>
                Minecraft Version
                {sortArrow("mcVersion")}
              </button>
              <button className="versions__head" onClick={() => toggleSort("version")}>
                Minigame Version
                {sortArrow("version")}
              </button>
              {visibleTypes.map((t) => (
                <span key={t} className="versions__head versions__head--static">
                  {typeLabel(t)}
                </span>
              ))}
              <span className="versions__head versions__head--static">All</span>
            </div>
            {visible.map((v) => {
              const isLatest = isShortlisted(v);
              return (
                <div
                  key={`${v.version}-${v.mcVersions.join(",")}`}
                  className={`versions__row${isLatest ? "" : " versions__row--archived"}`}
                >
                  <span title={sortedMc(v.mcVersions).join(", ")}>{mcRange(v.mcVersions)}</span>
                  <span>
                    {v.changelog ? (
                      <button
                        className="versions__changelog"
                        type="button"
                        onClick={() => void openRelease(v.changelog!)}
                      >
                        {v.version}
                      </button>
                    ) : (
                      v.version
                    )}
                  </span>
                  {visibleTypes.map((t) => (
                    <span key={t} className="versions__cell">
                      {dlButton(v.files?.[t], "Download", isLatest)}
                    </span>
                  ))}
                  <span className="versions__action">
                    {availableUrls(v).length > 0 ? (
                      <Button
                        className={`versions__dl ${isLatest ? "versions__dl--available" : "versions__dl--archived"}${
                          bundling.has(v.version) ? " mc-button--disabled" : ""
                        }`}
                        onClick={() => downloadBundle(v)}
                      >
                        {dlIcon}
                        {bundling.has(v.version) ? "…" : ".zip"}
                      </Button>
                    ) : (
                      <DisabledButton className="versions__dl">
                        {dlIcon}
                        .zip
                      </DisabledButton>
                    )}
                  </span>
                </div>
              );
            })}
            {visible.length === 0 && <p className="versions__empty">No matching versions</p>}
          </div>
        )}
        <Modal
          open={!!release}
          panelClassName="versions__release-panel"
          labelledBy="versions-release-title"
          closeLabel="Close release notes"
          onClose={() => setRelease(null)}
        >
          {release && (
            <>
              <h2 className="versions__release-title" id="versions-release-title">
                {release.title}
              </h2>
              {release.loading ? (
                <p>Loading release notes…</p>
              ) : release.error ? (
                <p>Release notes could not be loaded.</p>
              ) : (
                <CustomMarkdown text={release.body} slug={slug} />
              )}
              <a
                className="versions__release-link"
                href={release.url}
                target="_blank"
                rel="noreferrer"
              >
                View release on GitHub
              </a>
            </>
          )}
        </Modal>
        {visibleTypes.length > 0 && (
          <Pagination className="versions__pager" page={current} pages={pages} onChange={setPage} />
        )}
      </div>
    </>
  );
}
