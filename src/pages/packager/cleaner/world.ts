import JSZip from "jszip";
import {
  findArchiveRoot,
  findDatapacks,
  findDimensions,
  findStorage,
  isZippedDatapackPath,
  normalizePath,
} from "./discovery";
import {
  shouldDeleteEmptyFile,
  shouldDeleteWorldPath,
  type CleanupSettings,
} from "./rules";
import { findRemovedBiomes, replaceRegionBiomes } from "./biomes";
import { getWorldVersion, pruneEmptyChunks, supportedWorldVersions } from "./chunks";
import type { Change, Progress, Result, Selection, World } from "./types";

export async function openWorld(file: File): Promise<World> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const entries = Object.entries(zip.files);
  const root = findArchiveRoot(entries, "level.dat");
  return {
    entries,
    root,
    dimensions: findDimensions(entries, root),
    datapacks: findDatapacks(entries, root),
    storage: findStorage(entries, root),
  };
}

function matchesPack(path: string, pack: string): boolean {
  return isZippedDatapackPath(pack) ? path === pack : path.startsWith(pack);
}

export async function cleanWorld(
  world: World,
  selected: Selection,
  settings: CleanupSettings,
  progress: Progress,
): Promise<Result> {
  const { entries, root, datapacks } = world;
  progress("Analyzing datapacks...");
  const removedBiomes = selected.datapacks.size
    ? await findRemovedBiomes(entries, root, datapacks, selected.datapacks)
    : new Set<string>();
  const retained = datapacks.filter((path) => !selected.datapacks.has(path));
  const archives = new Map(
    retained
      .filter((path) => !isZippedDatapackPath(path))
      .map((path) => [path, new JSZip()]),
  );
  const zip = new JSZip();
  const changes: Change[] = [];
  const selectedDimensions = [...selected.dimensions];
  const selectedDatapacks = [...selected.datapacks];
  progress("Cleaning world...");
  for (const [path, entry] of entries) {
    const normalized = normalizePath(path);
    if (root && !normalized.startsWith(root)) continue;
    const worldPath = normalized.slice(root.length);
    if (!worldPath) continue;
    const deleted =
      selectedDimensions.some((prefix) => worldPath.startsWith(prefix)) ||
      selectedDatapacks.some((pack) => matchesPack(worldPath, pack)) ||
      selected.storage.has(worldPath) ||
      shouldDeleteWorldPath(worldPath, settings);
    if (deleted) {
      changes.push({ path: worldPath, removed: true, directory: entry.dir });
      continue;
    }
    const packPath = retained.find(
      (pack) => !isZippedDatapackPath(pack) && worldPath.startsWith(pack),
    );
    if (entry.dir) {
      changes.push({ path: worldPath, removed: !!packPath, directory: true });
      continue;
    }
    const content = await entry.async("uint8array");
    if (content.length === 0 && shouldDeleteEmptyFile(worldPath, settings)) {
      changes.push({ path: worldPath, removed: true });
      continue;
    }
    changes.push({ path: worldPath, removed: !!packPath });
    if (packPath)
      archives.get(packPath)!.file(worldPath.slice(packPath.length), content);
    else zip.file(worldPath, content);
  }
  progress("Packaging datapacks...");
  for (const [path, archive] of archives) {
    const outputPath = `${path.slice(0, -1)}.zip`;
    zip.file(
      outputPath,
      await archive.generateAsync({
        type: "uint8array",
        compression: "DEFLATE",
      }),
    );
    changes.push({ path: outputPath, removed: false });
  }
  progress("Pruning empty chunks...");
  for (const [path, content] of await pruneEmptyChunks(
    entries,
    root,
    selected.dimensions,
  )) {
    if (!zip.file(path)) continue;
    if (content === null) {
      zip.remove(path);
      changes.push({ path, removed: true });
    } else zip.file(path, content);
  }
  if (removedBiomes.size) {
    progress("Replacing biomes...");
    if (
      !supportedWorldVersions.has(
        (await getWorldVersion(entries, root)) ?? "",
      )
    )
      throw new Error("Unsupported world version");
    for (const [path, entry] of Object.entries(zip.files)) {
      if (entry.dir || !/(?:^|\/)region\/r\.-?\d+\.-?\d+\.mca$/i.test(path))
        continue;
      const updated = await replaceRegionBiomes(
        await entry.async("uint8array"),
        removedBiomes,
      );
      if (updated) zip.file(path, updated);
    }
  }
  return { zip, changes };
}
