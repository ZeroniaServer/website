import JSZip from "jszip";
import {
  findArchiveRoot,
  findResourceFolders,
  normalizePath,
} from "./discovery";
import {
  is64pxPng,
  removableMetadataPatterns,
  type CleanupSettings,
} from "./rules";
import type { Progress, ResourcePack, Result } from "./types";

export async function openResourcePack(file: File): Promise<ResourcePack> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const entries = Object.entries(zip.files);
  const metadata = entries.filter(
    ([path, entry]) =>
      !entry.dir &&
      (normalizePath(path) === "pack.mcmeta" ||
        normalizePath(path).endsWith("/pack.mcmeta")),
  );
  if (metadata.length !== 1)
    throw new Error(
      "The resource pack must contain exactly one pack.mcmeta file.",
    );
  const root = findArchiveRoot(entries, "pack.mcmeta");
  return { entries, root, folders: findResourceFolders(entries, root) };
}

export async function addResourcePack(
  result: Result,
  pack: ResourcePack,
  selectedFolders: Set<string>,
  settings: CleanupSettings,
  progress: Progress,
): Promise<number> {
  progress("Cleaning resource pack...", 0);
  const archive = new JSZip();
  const changes: Result["changes"] = [];
  let icon: Uint8Array | undefined;
  for (const [index, [path, entry]] of pack.entries.entries()) {
    progress("Cleaning resource pack...", (index / pack.entries.length) * 40);
    const normalized = normalizePath(path);
    if (pack.root && !normalized.startsWith(pack.root)) continue;
    const resourcePath = normalized.slice(pack.root.length);
    if (!resourcePath) continue;
    const removed =
      selectedFolders.has(resourcePath.split("/")[0]) ||
      removableMetadataPatterns.some((pattern) => pattern.test(resourcePath));
    changes.push({
      path: `resourcepacks/resources.zip/${resourcePath}`,
      removed,
      directory: entry.dir,
    });
    if (removed || entry.dir) continue;
    const content = await entry.async("uint8array");
    if (resourcePath === "pack.png" && is64pxPng(content)) icon = content;
    archive.file(resourcePath, content);
  }
  const packagedResource = await archive.generateAsync(
    { type: "uint8array", compression: "DEFLATE" },
    ({ percent }) =>
      progress("Packaging resource pack...", 40 + percent * 0.3),
  );
  result.zip.file("resourcepacks/resources.zip", packagedResource, { compression: "STORE" });
  changes.push({
    path: "resourcepacks/resources.zip/",
    removed: false,
    directory: true,
  });
  if (icon && settings.copyIcon) {
    result.zip.file("icon.png", icon);
    changes.push({ path: "icon.png", removed: false });
  }
  for (const change of changes) result.changes.push(change);
  return packagedResource.byteLength;
}
