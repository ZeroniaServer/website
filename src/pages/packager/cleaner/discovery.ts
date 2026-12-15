import type JSZip from "jszip";

export type ArchiveEntries = [string, JSZip.JSZipObject][];

const dimensionStorageFolders = new Set([
  "advancements",
  "data",
  "entities",
  "generated",
  "poi",
  "playerdata",
  "region",
  "stats",
]);

export function normalizePath(path: string): string {
  return path.replace(/\\/g, "/");
}

export function findArchiveRoot(
  entries: ArchiveEntries,
  rootFileName: string,
): string {
  const paths = entries
    .filter(([, entry]) => !entry.dir)
    .map(([path]) => normalizePath(path))
    .filter(
      (path) => path === rootFileName || path.endsWith(`/${rootFileName}`),
    );
  if (paths.length !== 1) return "";
  return paths[0] === rootFileName
    ? ""
    : paths[0].slice(0, -rootFileName.length);
}

export function findDimensions(
  entries: ArchiveEntries,
  root: string,
): string[] {
  const paths = new Set<string>();
  for (const [path] of entries) {
    const normalized = normalizePath(path);
    if (root && !normalized.startsWith(root)) continue;
    const parts = normalized.slice(root.length).split("/");
    if (parts[0] !== "dimensions" || parts.length < 4) continue;
    let index = -1;
    for (let i = 3; i < parts.length; i++) {
      if (dimensionStorageFolders.has(parts[i])) index = i;
    }
    if (index >= 3) paths.add(`${parts.slice(0, index).join("/")}/`);
  }
  return [...paths].sort((a, b) => a.localeCompare(b));
}

export function isZippedDatapackPath(path: string): boolean {
  return path.toLowerCase().endsWith(".zip");
}

export function findDatapacks(entries: ArchiveEntries, root: string): string[] {
  const paths = new Set<string>();
  for (const [path] of entries) {
    const normalized = normalizePath(path);
    if (root && !normalized.startsWith(root)) continue;
    const worldPath = normalized.slice(root.length);
    const parts = worldPath.split("/");
    if (parts[0] !== "datapacks") continue;
    if (parts.length === 2 && /\.zip$/i.test(parts[1])) {
      paths.add(worldPath);
      continue;
    }
    if (parts[parts.length - 1] !== "pack.mcmeta") continue;
    const packParts = parts.slice(1, -1);
    if (!packParts.length || packParts.some((part) => part.startsWith(".")))
      continue;
    paths.add(`${parts.slice(0, -1).join("/")}/`);
  }
  return [...paths].sort((a, b) => a.localeCompare(b));
}

export function findStorage(entries: ArchiveEntries, root: string): string[] {
  return entries
    .filter(([path, entry]) => {
      const normalized = normalizePath(path);
      if (entry.dir || !normalized.startsWith(root)) return false;
      const worldPath = normalized.slice(root.length);
      return (
        worldPath === "data/command_storage.dat" ||
        /^data\/[^/]+\/command_storage\.dat$/.test(worldPath) ||
        /^data\/command_storage_[^/]+\.dat$/.test(worldPath)
      );
    })
    .map(([path]) => normalizePath(path).slice(root.length))
    .sort();
}

export function findResourceFolders(
  entries: ArchiveEntries,
  root: string,
): string[] {
  const folders = new Set<string>();
  for (const [path, entry] of entries) {
    const normalized = normalizePath(path);
    if (root && !normalized.startsWith(root)) continue;
    const resourcePath = normalized.slice(root.length);
    const [folder] = resourcePath.split("/");
    if (
      folder &&
      !folder.startsWith(".") &&
      (entry.dir || resourcePath.includes("/"))
    )
      folders.add(folder);
  }
  return [...folders].sort((a, b) => a.localeCompare(b));
}
