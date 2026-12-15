import type { ArchiveEntries } from "./discovery";
export function findRemovedBiomes(
  entries: ArchiveEntries,
  root: string,
  datapacks: string[],
  selected: Set<string>,
): Promise<Set<string>>;
export function replaceRegionBiomes(
  bytes: Uint8Array,
  replacements: Set<string>,
): Promise<Uint8Array | null>;
