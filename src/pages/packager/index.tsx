import { useState } from "react";
import Section, { DEEPSLATE } from "../../components/sections/section";
import { Button } from "../../components/ui/button";
import Checkbox from "../../components/ui/checkbox";
import SelectionStep from "./components/form";
import ChangeTree from "./components/changes-tree";
import { keys, safeName, save, usePackager } from "./workflow";
import { toSmallCaps } from "../../lib/text";
import arrowUrl from "../../assets/sprites/arrow_down.png";
import loadingUrl from "../../assets/sprites/loading.svg";
import "./packager.css";

export default function Packager() {
  const {
    step,
    inventory,
    dimensions,
    setDimensions,
    datapacks,
    setDatapacks,
    storage,
    setStorage,
    folders,
    setFolders,
    resourceFolders,
    settings,
    setSettings,
    changes,
    filename,
    setFilename,
    fallbackName,
    busy,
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
    resourceUpload,
    finish,
    download,
  } = usePackager();
  const [dragging, setDragging] = useState(false);
  const hasChanges = step !== "upload" || changes.length > 0;
  const panelLabel = hasChanges ? "Changes" : "Information";
  const expanderLabel = hasChanges
    ? panelOpen
      ? "Collapse"
      : "Expand"
    : panelOpen
      ? "Read less"
      : "Read more";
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
            <h1>Packager 26.1–26.3</h1>
            <div className="packager__banner-line" aria-hidden="true" />
          </header>
          <div className="packager__case">
            <div
              className={`packager__drop${dragging ? " packager__drop--dragging" : ""}${step === "resource" ? " packager__drop--resource" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                if (!busy && (step === "upload" || step === "resource"))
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
              }}
            >
              {busy ? (
                <div role="status" aria-live="polite">
                  <img className="packager__loading" src={loadingUrl} alt="" />
                  {busy}
                </div>
              ) : (
                <>
                  {step === "upload" && (
                    <>
                      <svg
                        className="packager__upload-icon"
                        width="19"
                        height="21"
                        viewBox="0 0 19 21"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M10.5.5h-2v2h-2v2h-2v2h2v-2h2v12h2v-12h2v2h2v-2h-2v-2h-2zM4.5 8.5h-4v12h18v-12h-4v2h2v8h-14v-8h2z" />
                      </svg>
                      <Button
                        type="button"
                        className="mc-button--green"
                        onClick={() => fileInput.current?.click()}
                      >
                        Select Your World
                      </Button>
                    </>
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
                  {step === "datapacks" && (
                    <SelectionStep
                      title="Delete datapacks"
                      items={inventory.datapacks}
                      selected={datapacks}
                      onChange={setDatapacks}
                      onNext={() => void advanceDatapacks()}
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
                  {step === "resource" && (
                    <>
                      <svg
                        className="packager__upload-icon"
                        width="19"
                        height="21"
                        viewBox="0 0 19 21"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M10.5.5h-2v2h-2v2h-2v2h2v-2h2v12h2v-12h2v2h2v-2h-2v-2h-2zM4.5 8.5h-4v12h18v-12h-4v2h2v8h-14v-8h2z" />
                      </svg>
                      <div className="packager__actions">
                        <Button
                          type="button"
                          className="packager__resource-button"
                          onClick={() => resourceInput.current?.click()}
                        >
                          Select Resource Pack
                        </Button>
                        <Button type="button" onClick={() => void finish()}>
                          Skip
                        </Button>
                      </div>
                    </>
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
                  {step === "download" && (
                    <>
                      <div className="packager__download">
                        <input
                          className="ui-input packager__filename"
                          aria-label="Download filename"
                          size={Math.max(12, Math.min(filename.length, 36))}
                          value={filename}
                          onFocus={() => {
                            filenameBeforeEdit.current = filename;
                          }}
                          onChange={(event) => setFilename(event.target.value)}
                          onBlur={(event) =>
                            setFilename(
                              safeName(event.currentTarget.value, fallbackName),
                            )
                          }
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
                <h2 aria-label={panelLabel}>{toSmallCaps(panelLabel)}</h2>
                <button
                  type="button"
                  className="packager__expander"
                  aria-expanded={panelOpen}
                  aria-controls="packager-panel"
                  aria-label={expanderLabel}
                  onClick={() => setPanelOpen(!panelOpen)}
                >
                  {toSmallCaps(expanderLabel)}
                  <img
                    className="packager__expander-arrow"
                    src={arrowUrl}
                    alt=""
                  />
                </button>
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
                        It prepares Minecraft 26.1–26.3 world ZIPs by pruning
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
                      <h3 aria-label="Settings">{toSmallCaps("Settings")}</h3>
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
