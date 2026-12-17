import { replaceDatapacks } from "./cleaner/datapacks";
import { cleanWorld, openWorld } from "./cleaner/world";
import { addResourcePack, openResourcePack } from "./cleaner/resourcepacks";
import type { ResourcePack, Result, Selection, World } from "./cleaner/types";
import type { CleanupSettings } from "./cleaner/rules";

type Request =
  | { id: number; type: "world"; file: File }
  | {
      id: number;
      type: "clean";
      file?: File;
      datapackReplacement?: { file?: File };
      selection: Selection;
      settings: CleanupSettings;
      worldName: string;
    }
  | { id: number; type: "resource"; file: File }
  | { id: number; type: "datapacks"; file?: File }
  | {
      id: number;
      type: "finish";
      file?: File;
      preparedWorld?: { selection: Selection; settings: CleanupSettings; worldName: string };
      datapackReplacement?: { file?: File };
      folders?: Set<string>;
      settings: CleanupSettings;
    };

let world: World | undefined;
let resource: ResourcePack | undefined;
let result: Result | undefined;
const post = (message: unknown) => self.postMessage(message);

self.addEventListener("message", async (event: MessageEvent<Request>) => {
  const request = event.data;
  let lastMessage = "";
  let lastPercent = -1;
  const progress = (message: string, percent: number) => {
    const rounded = Math.floor(percent);
    if (message === lastMessage && rounded === lastPercent) return;
    lastMessage = message;
    lastPercent = rounded;
    post({ id: request.id, progress: message, percent: rounded });
  };
  try {
    let value: unknown;
    if (request.type === "world") {
      result = undefined;
      resource = undefined;
      world = await openWorld(request.file);
      value = {
        dimensions: world.dimensions,
        levelName: world.levelName,
        datapacks: world.datapacks,
        storage: world.storage,
        changes: world.entries.flatMap(([path, entry]) => {
          const normalized = path.replace(/\\/g, "/");
          if (world!.root && !normalized.startsWith(world!.root)) return [];
          const relative = normalized.slice(world!.root.length);
          return relative
            ? [{ path: relative, directory: entry.dir, removed: false }]
            : [];
        }),
      };
    } else if (request.type === "clean") {
      if (!world && request.file) {
        world = await openWorld(request.file);
        if (request.datapackReplacement) await replaceDatapacks(world, request.datapackReplacement.file);
      }
      if (!world) throw new Error("Select a world first.");
      result = await cleanWorld(
        world,
        request.selection,
        request.settings,
        progress,
        request.worldName,
      );
      value = result.changes;
    } else if (request.type === "datapacks") {
      if (!world) throw new Error("Select a world first.");
      await replaceDatapacks(world, request.file);
      result = undefined;
      value = world.datapacks;
    } else if (request.type === "resource") {
      resource = await openResourcePack(request.file);
      value = resource.folders;
    } else {
      if (!result && request.preparedWorld) {
        if (!world && request.file) {
          world = await openWorld(request.file);
          if (request.datapackReplacement) await replaceDatapacks(world, request.datapackReplacement.file);
        }
        if (world) {
          const prepared = request.preparedWorld;
          result = await cleanWorld(world, prepared.selection, prepared.settings, progress, prepared.worldName);
        }
      }
      if (!result) throw new Error("The world is not ready. Please upload it again.");
      let resourceSize: number | undefined;
      if (request.folders && resource)
        resourceSize = await addResourcePack(
          result,
          resource,
          request.folders,
          request.settings,
          progress,
        );
      const start = request.folders && resource ? 70 : 0;
      progress("Preparing download...", start);
      const blob = await result.zip.generateAsync(
        { type: "blob", compression: "DEFLATE" },
        ({ percent }) => {
          progress(
            "Preparing download...",
            start + (percent * (100 - start)) / 100,
          );
        },
      );
      value = { blob, changes: result.changes, resourceSize };
    }
    post({ id: request.id, value });
  } catch (error) {
    post({
      id: request.id,
      error: error instanceof Error ? error.message : "Processing failed.",
    });
  }
});
