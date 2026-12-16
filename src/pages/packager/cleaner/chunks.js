import { normalizePath } from "./discovery";
import { createNbtReader, decompressNbt } from "./nbt-reader";
import {
  readRegionFile,
  rebuildRegionFile,
  getChunkCoordinates,
} from "./region";

export const supportedWorldVersions = new Set([
  "26.1",
  "26.1.1",
  "26.1.2",
  "26.2",
  "26.3",
  "26.4",
]);
const airBlockStates = new Set([
  "minecraft:air",
  "minecraft:cave_air",
  "minecraft:void_air",
]);
const knownChunkFields = new Set([
  "xPos",
  "yPos",
  "zPos",
  "DataVersion",
  "Status",
  "LastUpdate",
  "InhabitedTime",
  "sections",
  "block_entities",
  "block_ticks",
  "fluid_ticks",
  "structures",
  "Heightmaps",
  "isLightOn",
  "PostProcessing",
  "CarvingMasks",
  "starlight.light_version",
  "blending_data",
  "entities",
  "carving_mask",
]);
const knownStructureFields = new Set(["starts", "References", "references"]);

function isEmptyList(value) {
  return value === undefined || (Array.isArray(value) && value.length === 0);
}

function isEmptyCompound(value) {
  return (
    value === undefined ||
    (value !== null && !Array.isArray(value) && Object.keys(value).length === 0)
  );
}

function isEmptyNestedList(value) {
  return Array.isArray(value) && value.every(isEmptyList);
}

function getBlockStateName(state) {
  if (typeof state === "string") return state;
  if (!state || typeof state !== "object" || Array.isArray(state)) return null;
  return state.Name ?? state.id ?? state[""] ?? null;
}

function isEmptyChunk(chunk, coordinates, worldVersion) {
  if (!chunk) return false;
  if (chunk.xPos !== coordinates.x || chunk.zPos !== coordinates.z)
    return false;
  if (!isEmptyNestedList(chunk.PostProcessing)) return false;
  if (
    chunk.below_zero_retrogen !== undefined ||
    chunk.UpgradeData !== undefined
  )
    return false;
  if (
    Object.keys(chunk).some(
      (key) =>
        !knownChunkFields.has(key) &&
        !(key === "status" && worldVersion === "26.4" && typeof chunk.status === "string"),
    )
  )
    return false;
  if (
    !Array.isArray(chunk.sections) ||
    !isEmptyList(chunk.entities) ||
    !isEmptyList(chunk.block_entities)
  )
    return false;
  if (!isEmptyList(chunk.block_ticks) || !isEmptyList(chunk.fluid_ticks))
    return false;

  const structures = chunk.structures;
  if (!isEmptyCompound(structures)) {
    if (Object.keys(structures).some((key) => !knownStructureFields.has(key)))
      return false;
    if (
      !isEmptyCompound(structures.starts) ||
      !isEmptyCompound(structures.References) ||
      !isEmptyCompound(structures.references)
    )
      return false;
  }

  return chunk.sections.every((section) => {
    const palette = section?.block_states?.palette;
    return (
      palette === undefined ||
      (Array.isArray(palette) &&
        palette.length > 0 &&
        palette.every((state) => airBlockStates.has(getBlockStateName(state))))
    );
  });
}

async function isEmptyEntityChunk(record) {
  if (!record) return true;
  try {
    const root = createNbtReader(
      await decompressNbt(record.payload, record.compression),
    );
    const entities = root.Entities ?? root.entities;
    return Array.isArray(entities) && entities.length === 0;
  } catch {
    return false;
  }
}

function matchingEntityPath(regionPath) {
  return regionPath.replace(/(^|\/)region\//, "$1entities/");
}

export async function getWorldVersion(pendingEntries, pendingWorldRoot) {
  const levelEntry = pendingEntries.find(([path, entry]) => {
    const normalizedPath = normalizePath(path);
    return !entry.dir && normalizedPath === `${pendingWorldRoot}level.dat`;
  })?.[1];
  if (!levelEntry) return null;

  try {
    const root = createNbtReader(
      await decompressNbt(await levelEntry.async("uint8array"), 1),
    );
    const version = root.Data?.Version || root.Version;
    return typeof version?.Name === "string" ? version.Name : null;
  } catch {
    return null;
  }
}

export async function pruneEmptyChunks(
  pendingEntries,
  pendingWorldRoot,
  selectedDimensions = new Set(),
  progress = () => {},
) {
  const output = new Map();
  const worldVersion = await getWorldVersion(pendingEntries, pendingWorldRoot);
  if (!supportedWorldVersions.has(worldVersion)) return output;

  const entriesByPath = new Map();
  const selectedDimensionPaths = [...selectedDimensions];
  for (const [path, entry] of pendingEntries) {
    const normalizedPath = normalizePath(path);
    if (
      !entry.dir &&
      (!pendingWorldRoot || normalizedPath.startsWith(pendingWorldRoot))
    ) {
      entriesByPath.set(normalizedPath.slice(pendingWorldRoot.length), entry);
    }
  }

  const regions = [...entriesByPath].filter(
    ([regionPath]) =>
      /(?:^|\/)region\/r\.-?\d+\.-?\d+\.mca$/i.test(regionPath) &&
      !selectedDimensionPaths.some((path) => regionPath.startsWith(path)),
  );
  for (const [regionIndex, [regionPath, regionEntry]] of regions.entries()) {
    progress(regionIndex / regions.length);

    try {
      const region = readRegionFile(await regionEntry.async("uint8array"));
      if (!region) continue;
      const entityPath = matchingEntityPath(regionPath);
      const entityEntry = entriesByPath.get(entityPath);
      const entities = entityEntry
        ? readRegionFile(await entityEntry.async("uint8array"))
        : null;
      if (entityEntry && !entities) continue;

      const removedIndexes = new Set();
      let processed = 0;
      for (const record of region.records.values()) {
        progress(
          (regionIndex + processed / region.records.size) / regions.length,
        );
        processed += 1;
        const coordinates = getChunkCoordinates(regionPath, record.index);
        if (
          !coordinates ||
          !(await isEmptyEntityChunk(entities?.records.get(record.index)))
        )
          continue;

        try {
          const chunk = createNbtReader(
            await decompressNbt(record.payload, record.compression),
          );
          if (isEmptyChunk(chunk, coordinates, worldVersion))
            removedIndexes.add(record.index);
        } catch {
          continue;
        }
      }

      if (!removedIndexes.size) continue;
      output.set(regionPath, rebuildRegionFile(region, removedIndexes));
      if (entities)
        output.set(entityPath, rebuildRegionFile(entities, removedIndexes));
    } catch {
      continue;
    }
  }

  return output;
}
