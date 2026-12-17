import { downloadGithubResource } from "./github-resource";
import { useEffect, useRef, useState } from "react";
import {
  defaultCleanupSettings,
  type CleanupSettings,
} from "./cleaner/rules";
import { nbtRules } from "./cleaner/nbt-rules";
import type { Change, Selection } from "./cleaner/types";

type Step =
  | "upload"
  | "name"
  | "dimensions"
  | "datapack-upload"
  | "datapacks"
  | "storage"
  | "nbt"
  | "resource"
  | "folders"
  | "download";
type Inventory = {
  levelName: string;
  dimensions: string[];
  datapacks: string[];
  storage: string[];
  changes: Change[];
};
export const keys = {
  dimensions: "atlas-cleaner-selected-dimensions",
  datapacks: "atlas-cleaner-selected-datapacks",
  storage: "atlas-cleaner-selected-command-storage",
  nbtRules: "atlas-cleaner-selected-nbt-rules",
  folders: "atlas-cleaner-selected-resource-folders",
  settings: "atlas-cleaner-cleanup-settings",
  worldName: "atlas-cleaner-world-name",
  recentWorldNames: "atlas-cleaner-recent-world-names",
};
export function readRecentWorldNames(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(keys.recentWorldNames) ?? "null");
    if (Array.isArray(saved))
      return saved.filter((name): name is string => typeof name === "string" && !!name.trim()).slice(0, 10);
    const previous = readWorldName();
    return previous.trim() ? [previous.replace(/&([0-9a-fk-or])/gi, "§$1")] : [];
  } catch {
    return [];
  }
}
function readWorldName(): string {
  try {
    const value = JSON.parse(localStorage.getItem(keys.worldName) ?? '""');
    return typeof value === "string" ? value : "";
  } catch {
    return "";
  }
}
function readItems(key: string): Set<string> {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    return new Set(
      Array.isArray(value)
        ? value.filter((item) => typeof item === "string")
        : [],
    );
  } catch {
    return new Set();
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Storage is optional. */
  }
}
function readSettings(): CleanupSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(keys.settings) ?? "null");
    return Object.fromEntries(
      Object.entries(defaultCleanupSettings).map(([key, fallback]) => [
        key,
        saved && key in saved ? Boolean(saved[key]) : fallback,
      ]),
    ) as unknown as CleanupSettings;
  } catch {
    return { ...defaultCleanupSettings };
  }
}
export function safeName(name: string, fallback: string): string {
  const value = name.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, "-") || fallback;
  return /\.zip$/i.test(value) ? value : `${value}.zip`;
}

export function usePackager() {
  const [step, setStep] = useState<Step>("upload");
  const [worldName, setWorldName] = useState("");
  const [inventory, setInventory] = useState<Inventory>({
    levelName: "",
    dimensions: [],
    datapacks: [],
    storage: [],
    changes: [],
  });
  const [dimensions, setDimensions] = useState(() =>
    readItems(keys.dimensions),
  );
  const [datapacks, setDatapacks] = useState(() => readItems(keys.datapacks));
  const [storage, setStorage] = useState(() => readItems(keys.storage));
  const [selectedNbtRules, setSelectedNbtRules] = useState(() => readItems(keys.nbtRules));
  const [folders, setFolders] = useState(() => readItems(keys.folders));
  const [resourceFolders, setResourceFolders] = useState<string[]>([]);
  const [settings, setSettings] = useState(readSettings);
  const [runSettings, setRunSettings] = useState(settings);
  const [changes, setChanges] = useState<Change[]>([]);
  const [blob, setBlob] = useState<Blob>();
  const [worldSize, setWorldSize] = useState(0);
  const [includedResourceSize, setIncludedResourceSize] = useState<number>();
  const [filename, setFilename] = useState("Filename.zip");
  const [fallbackName, setFallbackName] = useState("Filename.zip");
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const worker = useRef<Worker>();
  const worldFile = useRef<File>();
  const datapackReplacement = useRef<{ file?: File }>();
  const preparedWorld = useRef<{ selection: Selection; settings: CleanupSettings; worldName: string }>();
  const counter = useRef(0);
  const pending = useRef(
    new Map<
      number,
      { resolve: (value: unknown) => void; reject: (error: Error) => void }
    >(),
  );
  const fileInput = useRef<HTMLInputElement>(null);
  const resourceInput = useRef<HTMLInputElement>(null);
  const filenameBeforeEdit = useRef(filename);

  useEffect(() => {
    const instance = new Worker(
      new URL("./worker.ts", import.meta.url),
      {
        type: "module",
      },
    );
    worker.current = instance;
    instance.onmessage = ({ data }) => {
      if (data.progress) {
        setBusy(data.progress);
        setProgress(data.percent);
        return;
      }
      const task = pending.current.get(data.id);
      if (!task) return;
      pending.current.delete(data.id);
      if (data.error) task.reject(new Error(data.error));
      else task.resolve(data.value);
    };
    instance.onerror = () => {
      instance.terminate();
      worker.current = undefined;
      for (const task of pending.current.values())
        task.reject(new Error("The processing worker stopped unexpectedly."));
      pending.current.clear();
    };
    const tasks = pending.current;
    return () => {
      instance.terminate();
      for (const task of tasks.values()) task.reject(new Error("Page closed."));
      tasks.clear();
    };
  }, []);

  function request<T>(message: Record<string, unknown>): Promise<T> {
    return new Promise((resolve, reject) => {
      if (!worker.current) {
        reject(new Error("The packager is not ready yet."));
        return;
      }
      const id = ++counter.current;
      pending.current.set(id, {
        resolve: (value) => resolve(value as T),
        reject,
      });
      worker.current.postMessage({ ...message, id });
    });
  }
  async function run<T>(
    label: string,
    action: () => Promise<T>,
  ): Promise<T | undefined> {
    setError("");
    setBusy(label);
    setProgress(0);
    try {
      return await action();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Processing failed.");
      return undefined;
    } finally {
      setBusy("");
    }
  }
  async function upload(file?: File) {
    if (!file || busy) return;
    const found = await run("Loading world...", () =>
      request<Inventory>({ type: "world", file }),
    );
    if (!found) return;
    worldFile.current = file;
    datapackReplacement.current = undefined;
    setWorldSize(file.size);
    setIncludedResourceSize(undefined);
    const name = `${file.name.replace(/\.zip$/i, "")}-cleaned.zip`;
    setFallbackName(name);
    setFilename(name);
    setBlob(undefined);
    setChanges(found.changes);
    setInventory(found);
    setWorldName(found.levelName);
    setPanelOpen(false);
    setStep("name");
  }
  async function advanceName(name: string) {
    setWorldName(name);
    if (name.trim()) {
      const recent = readRecentWorldNames().filter((item) => item !== name);
      save(keys.recentWorldNames, [name, ...recent].slice(0, 10));
    }
    if (inventory.dimensions.length > 1) setStep("dimensions");
    else if (inventory.datapacks.length) setStep("datapacks");
    else setStep("datapack-upload");
  }
  async function process(
    found: Inventory,
    selectedDimensions: Set<string>,
    selectedDatapacks: Set<string>,
    selectedStorage: Set<string>,
    name = worldName,
  ) {
    const selection: Selection = {
      dimensions: selectedDimensions,
      datapacks: selectedDatapacks,
      storage: selectedStorage,
      nbtRules: new Set(nbtRules.filter((rule) => selectedNbtRules.has(rule.id) && !selectedStorage.has(rule.file)).map((rule) => rule.id)),
    };
    const snapshot = { ...settings };
    preparedWorld.current = { selection, settings: snapshot, worldName: name };
    setRunSettings(snapshot);
    const result = await run("Analyzing world...", () =>
      request<Change[]>({ type: "clean", file: worldFile.current, datapackReplacement: datapackReplacement.current, selection, settings: snapshot, worldName: name }),
    );
    if (result) {
      setChanges(result);
      setStep("resource");
    } else if (found.datapacks.length) setStep("datapacks");
    else if (found.storage.length) setStep("storage");
    else if (found.dimensions.length > 1) setStep("dimensions");
    else setStep("upload");
  }
  async function advanceDimensions() {
    const chosen = new Set(
      inventory.dimensions.filter((item) => dimensions.has(item)),
    );
    save(keys.dimensions, [...chosen]);
    if (inventory.datapacks.length) setStep("datapacks");
    else setStep("datapack-upload");
  }
  async function advanceDatapacks() {
    const chosen = new Set(
      inventory.datapacks.filter((item) => datapacks.has(item)),
    );
    save(keys.datapacks, [...chosen]);
    const dims =
      inventory.dimensions.length > 1
        ? new Set(inventory.dimensions.filter((item) => dimensions.has(item)))
        : new Set<string>();
    if (inventory.storage.length) setStep("storage");
    else await process(inventory, dims, chosen, new Set());
  }
  async function advanceStorage() {
    const chosen = new Set(
      inventory.storage.filter((item) => storage.has(item)),
    );
    save(keys.storage, [...chosen]);
    if (nbtRules.some((rule) => inventory.storage.includes(rule.file) && !chosen.has(rule.file))) {
      setStep("nbt");
      return;
    }
    await process(
      inventory,
      inventory.dimensions.length > 1
        ? new Set(inventory.dimensions.filter((item) => dimensions.has(item)))
        : new Set(),
      new Set(inventory.datapacks.filter((item) => datapacks.has(item))),
      chosen,
    );
  }
  async function advanceNbt() {
    save(keys.nbtRules, [...selectedNbtRules]);
    await process(inventory, new Set(inventory.dimensions.filter((item) => inventory.dimensions.length > 1 && dimensions.has(item))), new Set(inventory.datapacks.filter((item) => datapacks.has(item))), new Set(inventory.storage.filter((item) => storage.has(item))));
  }
  async function reuploadDatapacks() {
    const found = await run("Removing datapacks...", () =>
      request<string[]>({ type: "datapacks" }),
    );
    if (!found) return;
    datapackReplacement.current = {};
    setInventory((current) => ({ ...current, datapacks: found }));
    setDatapacks(new Set());
    setStep("datapack-upload");
  }
  async function datapackUpload(file?: File) {
    if (!file || busy) return;
    const found = await run("Loading datapacks...", () =>
      request<string[]>({ type: "datapacks", file }),
    );
    if (!found) return;
    datapackReplacement.current = { file };
    setInventory((current) => ({ ...current, datapacks: found }));
    setDatapacks(new Set());
    setStep("datapacks");
  }
  async function datapacksFromGithub(repository: string, branch: string) {
    if (!repository || !branch || busy) return;
    const file = await run("Downloading pack...", () =>
      downloadGithubResource(repository, branch, setProgress, "data"),
    );
    if (file) await datapackUpload(file);
  }
  async function skipDatapacks() {
    if (inventory.storage.length) setStep("storage");
    else await process(inventory, new Set(inventory.dimensions.filter((item) => inventory.dimensions.length > 1 && dimensions.has(item))), new Set(), new Set());
  }
  async function resourceUpload(file?: File) {
    if (!file || busy) return;
    const found = await run("Loading resource pack...", () =>
      request<string[]>({ type: "resource", file }),
    );
    if (!found) return;
    setResourceFolders(found);
    if (found.some((item) => item !== "assets")) setStep("folders");
    else await finish(new Set());
  }
  async function resourceFromGithub(repository: string, branch: string) {
    if (!repository || !branch || busy) return;
    const file = await run("Downloading pack...", () =>
      downloadGithubResource(repository, branch, setProgress),
    );
    if (file) await resourceUpload(file);
  }
  async function finish(selectedFolders?: Set<string>) {
    const output = await run("Preparing download...", () =>
      request<{ blob: Blob; changes: Change[]; resourceSize?: number }>({
        type: "finish",
        file: worldFile.current,
        preparedWorld: preparedWorld.current,
        datapackReplacement: datapackReplacement.current,
        folders: selectedFolders,
        settings: runSettings,
      }),
    );
    if (output) {
      setBlob(output.blob);
      setIncludedResourceSize(output.resourceSize);
      setChanges(output.changes);
      setStep("download");
    } else setStep("resource");
  }
  function download() {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = safeName(filename, fallbackName);
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return {
    step,
    worldName,
    setWorldName,
    advanceName,
    setStep,
    inventory,
    dimensions,
    setDimensions,
    datapacks,
    setDatapacks,
    storage,
    setStorage,
    selectedNbtRules,
    setSelectedNbtRules,
    advanceNbt,
    folders,
    setFolders,
    resourceFolders,
    settings,
    setSettings,
    changes,
    setChanges,
    blob,
    worldSize,
    includedResourceSize,
    setBlob,
    filename,
    setFilename,
    fallbackName,
    busy,
    progress,
    error,
    panelOpen,
    setPanelOpen,
    fileInput,
    resourceInput,
    filenameBeforeEdit,
    upload,
    advanceDimensions,
    advanceDatapacks,
    advanceStorage,
    datapackUpload,
    datapacksFromGithub,
    reuploadDatapacks,
    skipDatapacks,
    resourceUpload,
    resourceFromGithub,
    finish,
    download,
  };
}
