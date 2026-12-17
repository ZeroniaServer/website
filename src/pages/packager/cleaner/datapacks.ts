import JSZip from "jszip";
import { findDatapacks, normalizePath } from "./discovery";
import type { World } from "./types";

export async function replaceDatapacks(world: World, file?: File): Promise<void> {
  const replacement = new JSZip();
  if (file) {
    const source = await JSZip.loadAsync(await file.arrayBuffer());
    const entries = Object.entries(source.files);
    const roots = entries
      .filter(([path, entry]) => !entry.dir && (path === "pack.mcmeta" || path.endsWith("/pack.mcmeta")))
      .map(([path]) => path.slice(0, -"pack.mcmeta".length))
      .sort((a, b) => b.length - a.length);
    if (!roots.length) throw new Error("No datapacks found in the ZIP file.");
    const names = roots.map((root) => root ? root.replace(/\/$/, "").split("/").pop()! : file.name.replace(/\.zip$/i, ""));
    if (new Set(names.map((name) => name.toLowerCase())).size !== names.length)
      throw new Error("The ZIP contains datapacks with duplicate names.");
    for (const [path, entry] of entries) {
      if (entry.dir) continue;
      const index = roots.findIndex((root) => path.startsWith(root));
      if (index < 0) continue;
      const relative = path.slice(roots[index].length);
      replacement.file(`${world.root}datapacks/${names[index]}/${relative}`, await entry.async("uint8array"));
    }
  }
  const remaining = world.entries.filter(([path]) => {
    const normalized = normalizePath(path);
    return !normalized.startsWith(`${world.root}datapacks/`);
  });
  world.entries = [...remaining, ...Object.entries(replacement.files)];
  world.datapacks = findDatapacks(world.entries, world.root);
  world.replacedDatapacks = true;
}
