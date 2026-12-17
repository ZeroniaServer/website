import type JSZip from "jszip";
import type { ArchiveEntries } from "./discovery";

export interface World {
  entries: ArchiveEntries;
  root: string;
  levelName: string;
  dimensions: string[];
  datapacks: string[];
  replacedDatapacks?: boolean;
  storage: string[];
}
export interface ResourcePack {
  entries: ArchiveEntries;
  root: string;
  folders: string[];
}
export interface Selection {
  dimensions: Set<string>;
  datapacks: Set<string>;
  storage: Set<string>;
  nbtRules: Set<string>;
}
export interface Change {
  path: string;
  removed: boolean;
  directory?: boolean;
  modified?: string;
}
export interface Result {
  zip: JSZip;
  changes: Change[];
}
export type Progress = (message: string, percent: number) => void;
