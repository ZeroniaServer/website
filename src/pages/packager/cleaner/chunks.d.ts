import type { ArchiveEntries } from "./discovery";
export const supportedWorldVersions: Set<string>;
export function getWorldVersion(
  entries: ArchiveEntries,
  root: string,
): Promise<string | null>;
export function pruneEmptyChunks(
  entries: ArchiveEntries,
  root: string,
  selectedDimensions: Set<string>,
): Promise<Map<string, Uint8Array | null>>;
