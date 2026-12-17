import { nbtRules } from "./cleaner/nbt-rules";
import { useState } from "react";
import Section, { DEEPSLATE } from "../../components/sections/section";
import { Button } from "../../components/ui/button";
import Checkbox from "../../components/ui/checkbox";
import ResourceSelection from "./components/resource-selection";
import resourcePacks from "./resource-packs.json";
import availableDatapacks from "./datapacks.json";
import SelectionStep from "./components/form";
import ChangeTree from "./components/changes-tree";
import WorldName from "./components/world-name";
import { keys, safeName, save, usePackager } from "./workflow";
import uploadUrl from "../../assets/sprites/upload.png";
import "./packager.css";

function formatSize(bytes: number): string {
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${unit === 0 ? size : Number(size.toFixed(2))} ${units[unit]}`;
}

export default function Packager() {
  const {
    step,
    worldName,
    advanceName,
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
    blob,
    worldSize,
    includedResourceSize,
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
  } = usePackager();
  const [dragging, setDragging] = useState(false);
  const hasChanges = step !== "upload" || changes.length > 0;
  const panelLabel = hasChanges ? "Changes" : "Information";
  return (
    <main className="packager">
      <Section
        id="packager"
        pool={DEEPSLATE}
        ore="none"
        className="packager__section"
      >
        <div className="packager__workspace">
          <header className="packager__banner">
            <h1>Packager 26.1–26.4</h1>
            <div className="packager__banner-line" aria-hidden="true" />
          </header>
          <div className="packager__case">
            <div
              className={`packager__drop${dragging ? " packager__drop--dragging" : ""}${step === "resource" ? " packager__drop--resource" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                if (!busy && (step === "upload" || step === "resource" || step === "datapack-upload"))
                  setDragging(true);
              }}
              onDragLeave={(event) => {
                if (
                  !event.currentTarget.contains(
                    event.relatedTarget as Node | null,
                  )
                )
                  setDragging(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                if (step === "upload") void upload(event.dataTransfer.files[0]);
                if (step === "resource")
                  void resourceUpload(event.dataTransfer.files[0]);
                if (step === "datapack-upload")
                  void datapackUpload(event.dataTransfer.files[0]);
              }}
            >
              {busy ? (
                <div className="packager__progress-status">
                  <div
                    className="packager__progress"
                    role="progressbar"
                    aria-label={busy}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                  >
                    <div
                      className="packager__progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span role="status" aria-live="polite">
                    {busy} <span aria-hidden="true">{progress}%</span>
                  </span>
                </div>
              ) : (
                <>
                  {step === "upload" && (
                    <>
                      <img
                        className="packager__upload-icon"
                        width="21"
                        height="21"
                        src={uploadUrl}
                        alt=""
                      />
                      <Button
                        type="button"
                        className="mc-button--green"
                        onClick={() => fileInput.current?.click()}
                      >
                        Select Your World
                      </Button>
                    </>
                  )}
                  {step === "name" && (
                    <WorldName
                      value={worldName}
                      onNext={(value) => void advanceName(value)}
                    />
                  )}
                  {step === "dimensions" && (
                    <SelectionStep
                      title="Delete dimensions"
                      items={inventory.dimensions}
                      selected={dimensions}
                      onChange={setDimensions}
                      onNext={() => void advanceDimensions()}
                      label={(path) => {
                        const parts = path.split("/");
                        return `${parts[1]}:${parts.slice(2, -1).join("/")}`;
                      }}
                    />
                  )}
                  {step === "datapack-upload" && (
                    <ResourceSelection
                      title="Select Datapack"
                      packs={availableDatapacks}
                      storageKey="packager-datapack-repository"
                      onNext={(url, branch) => void datapacksFromGithub(url, branch)}
                      onSkip={() => void skipDatapacks()}
                    />
                  )}
                  {step === "datapacks" && (
                    <SelectionStep
                      title="Delete datapacks"
                      items={inventory.datapacks}
                      selected={datapacks}
                      onChange={setDatapacks}
                      onNext={() => void advanceDatapacks()}
                      onReupload={() => void reuploadDatapacks()}
                      label={(path) =>
                        path.slice("datapacks/".length).replace(/\/$/, "")
                      }
                    />
                  )}
                  {step === "storage" && (
                    <SelectionStep
                      title="Delete command storage"
                      items={inventory.storage}
                      selected={storage}
                      onChange={setStorage}
                      onNext={() => void advanceStorage()}
                      label={(path) => path.slice("data/".length)}
                    />
                  )}
                  {step === "nbt" && (
                    <SelectionStep variant="default" title="NBT rules" items={nbtRules.filter((rule) => inventory.storage.includes(rule.file) && !storage.has(rule.file)).map((rule) => rule.id)} selected={selectedNbtRules} onChange={setSelectedNbtRules} onNext={() => void advanceNbt()} label={(id) => nbtRules.find((rule) => rule.id === id)?.label ?? id} />
                  )}
                  {step === "resource" && (
                    <ResourceSelection
                      title="Select Resource Pack"
                      packs={resourcePacks}
                      storageKey="packager-resource-repository"
                      onNext={(url, branch) => void resourceFromGithub(url, branch)}
                      onSkip={() => void finish()}
                    />
                  )}
                  {step === "folders" && (
                    <SelectionStep
                      title="Delete resource pack overlays"
                      items={resourceFolders}
                      selected={folders}
                      onChange={setFolders}
                      fixed="assets"
                      onNext={() => {
                        const chosen = new Set(
                          resourceFolders.filter(
                            (item) => item !== "assets" && folders.has(item),
                          ),
                        );
                        save(keys.folders, [...chosen]);
                        void finish(chosen);
                      }}
                    />
                  )}
                  {step === "download" && blob && (
                    <>
                      <div className="packager__download">
                        <input
                          className="ui-input packager__filename"
                          aria-label="Download filename"
                          defaultValue={filename}
                          onFocus={(event) => {
                            filenameBeforeEdit.current = event.currentTarget.value;
                          }}
                          onBlur={(event) => {
                            const name = safeName(event.currentTarget.value, fallbackName);
                            event.currentTarget.value = name;
                            setFilename(name);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter")
                              event.currentTarget.blur();
                            if (event.key === "Escape") {
                              event.currentTarget.value =
                                filenameBeforeEdit.current;
                              event.currentTarget.blur();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          className="mc-button--green"
                          onClick={download}
                        >
                          Download
                        </Button>
                        <p className="packager__sizes">
                          <s aria-label={`Original world: ${formatSize(worldSize)}`}>
                            {formatSize(worldSize)}
                          </s>{" "}
                          <span aria-hidden="true">→</span>{" "}
                          <span
                            className="packager__size-result"
                            aria-label={`Packaged world: ${formatSize(blob.size - (includedResourceSize ?? 0))}`}
                          >
                            {formatSize(blob.size - (includedResourceSize ?? 0))}
                          </span>
                          {includedResourceSize !== undefined && (
                            <>
                              {" + "}
                              <span aria-label={`Resource pack: ${formatSize(includedResourceSize)}`}>
                                {formatSize(includedResourceSize)}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </>
                  )}
                </>
              )}
              <input
                ref={fileInput}
                type="file"
                accept=".zip"
                hidden
                onChange={(event) => {
                  void upload(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <input
                ref={resourceInput}
                type="file"
                accept=".zip"
                hidden
                onChange={(event) => {
                  void resourceUpload(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </div>
            {error && (
              <p className="packager__error" role="alert">
                {error}
              </p>
            )}
            <div className="packager__panel">
              <div className="packager__panel-heading">
                <h2>
                  <button
                    type="button"
                    className="packager__expander small-caps"
                    aria-expanded={panelOpen}
                    aria-controls="packager-panel"
                    onClick={() => setPanelOpen(!panelOpen)}
                  >
                    <span className="packager__expander-arrow" aria-hidden="true" />
                    {panelLabel}
                  </button>
                </h2>
              </div>
              <div
                id="packager-panel"
                className={`packager__panel-content${panelOpen ? " packager__panel-content--open" : ""}`}
                aria-hidden={!panelOpen}
              >
                <div>
                  {hasChanges ? (
                    <ChangeTree changes={changes} />
                  ) : (
                    <>
                      <p>
                        What does this site do?
                        <br />
                        It prepares Minecraft 26.1–26.4 world ZIPs by pruning
                        fully empty chunks and removing 0kb region files, player
                        data,
                        <code> level.dat_old</code>, <code>session.lock</code>,
                        hidden files, and unneeded documentation.
                      </p>
                      <p>
                        Settings control optional scoreboard, generated, poi,
                        and resource-pack icon cleanup. Dimensions and datapacks
                        can also be selected for removal, and resource packs are
                        cleaned and packaged automatically.
                      </p>
                      <h3 className="small-caps">Settings</h3>
                      <div className="packager__settings">
                        {(
                          [
                            [
                              "removeScoreboard",
                              "Remove scoreboard.dat",
                              "delete",
                            ],
                            ["removeGenerated", "Remove generated", "delete"],
                            ["removePoi", "Remove poi folders", "delete"],
                            ["copyIcon", "Copy icon.png", "default"],
                          ] as const
                        ).map(([key, label, variant]) => (
                          <Checkbox
                            key={key}
                            variant={variant}
                            className="packager__selection-row"
                            checked={settings[key]}
                            onChange={(event) => {
                              const next = {
                                ...settings,
                                [key]: event.target.checked,
                              };
                              setSettings(next);
                              save(keys.settings, next);
                            }}
                          >
                            {label}
                          </Checkbox>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Section>
    </main>
  );
}
