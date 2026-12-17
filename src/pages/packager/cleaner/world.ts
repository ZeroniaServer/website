import JSZip from "jszip";
import { applyNbtRules, nbtRules } from "./nbt-rules";
import { readLevelName, updateLevelMetadata } from "./level";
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
  const levelEntry = entries.find(([path, entry]) => !entry.dir && normalizePath(path) === `${root}level.dat`);
  if (!levelEntry) throw new Error("World is missing level.dat.");
  return {
    entries,
    root,
    levelName: readLevelName(await levelEntry[1].async("uint8array")),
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
  worldName: string,
): Promise<Result> {
  const { entries, root, datapacks } = world;
  progress("Analyzing datapacks...", 0);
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
  progress("Cleaning world...", 5);
  for (const [index, [path, entry]] of entries.entries()) {
    progress("Cleaning world...", 5 + (index / entries.length) * 35);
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
    let content = await entry.async("uint8array");
    const appliedRules = nbtRules.filter((rule) => rule.file === worldPath && selected.nbtRules.has(rule.id));
    if (appliedRules.length) content = applyNbtRules(content, worldPath, selected.nbtRules);
    if (worldPath === "level.dat") {
      content = updateLevelMetadata(
        content,
        worldName,
        world.replacedDatapacks
          ? retained.map((pack) => {
              const name = pack.slice("datapacks/".length).replace(/\/$/, "");
              return isZippedDatapackPath(pack) ? name : `${name}.zip`;
            })
          : undefined,
      );
    }
    if (content.length === 0 && shouldDeleteEmptyFile(worldPath, settings)) {
      changes.push({ path: worldPath, removed: true });
      continue;
    }
    changes.push({ path: worldPath, removed: !!packPath, modified: appliedRules.map((rule) => rule.label).join(", ") || undefined });
    if (packPath)
      archives.get(packPath)!.file(worldPath.slice(packPath.length), content);
    else zip.file(worldPath, content);
  }
  progress("Packaging datapacks...", 40);
  for (const [index, [path, archive]] of [...archives].entries()) {
    const outputPath = `${path.slice(0, -1)}.zip`;
    zip.file(
      outputPath,
      await archive.generateAsync(
        { type: "uint8array", compression: "DEFLATE" },
        ({ percent }) =>
          progress(
            "Packaging datapacks...",
            40 + ((index + percent / 100) / archives.size) * 10,
          ),
      ),
    );
    changes.push({ path: outputPath, removed: false });
  }
  progress("Pruning empty chunks...", 50);
  for (const [path, content] of await pruneEmptyChunks(
    entries,
    root,
    selected.dimensions,
    (fraction) =>
      progress(
        "Pruning empty chunks...",
        50 + fraction * (removedBiomes.size ? 35 : 50),
      ),
  )) {
    if (!zip.file(path)) continue;
    if (content === null) {
      zip.remove(path);
      changes.push({ path, removed: true });
    } else zip.file(path, content);
  }
  if (removedBiomes.size) {
    progress("Replacing biomes...", 85);
    if (
      !supportedWorldVersions.has(
        (await getWorldVersion(entries, root)) ?? "",
      )
    )
      throw new Error("Unsupported world version");
    const regions = Object.entries(zip.files).filter(
      ([path, entry]) =>
        !entry.dir && /(?:^|\/)region\/r\.-?\d+\.-?\d+\.mca$/i.test(path),
    );
    for (const [index, [path, entry]] of regions.entries()) {
      progress("Replacing biomes...", 85 + (index / regions.length) * 15);
      const updated = await replaceRegionBiomes(
        await entry.async("uint8array"),
        removedBiomes,
      );
      if (updated) zip.file(path, updated);
    }
  }
  return { zip, changes };
}
