import { useEffect, useState } from "react";
import { Button } from "../../../components/ui/button";
import DropdownMenu from "../../../components/ui/dropdown-menu";
type Pack = { label: string; url: string };

export default function ResourceSelection({ onNext, onSkip, packs, title, storageKey }: {
  onNext: (url: string, branch: string) => void;
  onSkip: () => void;
  packs: Pack[];
  title: string;
  storageKey: string;
}) {
  const [url, setUrl] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey) ?? "";
      return packs.find((pack) => pack.url === saved || pack.url.split("/").pop() === saved.split("/").pop())?.url ?? "";
    } catch { return ""; }
  });
  const [packOpen, setPackOpen] = useState(false);
  const [branchOpen, setBranchOpen] = useState(false);
  const [branches, setBranches] = useState<string[]>([]);
  const [branch, setBranch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    setBranches([]);
    setBranch("");
    setError("");
    if (!url) { setLoading(false); return; }
    const controller = new AbortController();
    setLoading(true);
    async function load() {
      try {
        const api = url;
        const [metadata, firstPage] = await Promise.all([
          fetch(api, { signal: controller.signal }),
          fetch(`${api}/branches?per_page=100&page=1`, { signal: controller.signal }),
        ]);
        if (!metadata.ok) throw new Error(`Could not load repository (HTTP ${metadata.status}).`);
        const info = await metadata.json() as { default_branch: string };
        const names: string[] = [];
        for (let page = 1; ; page++) {
          const response = page === 1 ? firstPage : await fetch(`${api}/branches?per_page=100&page=${page}`, { signal: controller.signal });
          if (!response.ok) throw new Error(`Could not load branches (HTTP ${response.status}).`);
          const items = await response.json() as { name: string }[];
          names.push(...items.map((item) => item.name));
          if (items.length < 100) break;
        }
        if (!names.length) throw new Error("No branches found.");
        setBranches(names);
        setBranch(names.includes(info.default_branch) ? info.default_branch : names[0]);
      } catch (reason) {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load branches.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [url, retry]);

  function selectPack(value: string) {
    if (value === url) {
      setPackOpen(false);
      return;
    }
    setBranch("");
    setBranches([]);
    setUrl(value);
    setPackOpen(false);
    setBranchOpen(false);
    try { localStorage.setItem(storageKey, value); } catch { /* Storage may be unavailable. */ }
  }

  return (
    <div className="packager__selection">
      <h2 className="small-caps">{title}</h2>
      <div className="packager__resource-select">
        <DropdownMenu classPrefix="packager-resource" label={packs.find((pack) => pack.url === url)?.label ?? "Select pack"} open={packOpen} onOpenChange={setPackOpen} ariaLabel="Select pack">
          <button type="button" className="ui-filter__option" onClick={() => selectPack("")}>Select pack</button>
          {packs.map((pack) => <button key={pack.url} type="button" className="ui-filter__option" onClick={() => selectPack(pack.url)}>{pack.label}</button>)}
        </DropdownMenu>
        {url && <DropdownMenu classPrefix="packager-resource" label={loading ? "Loading..." : branch || "Select a branch"} open={branchOpen} onOpenChange={setBranchOpen} ariaLabel="Select a branch">
          {branches.map((name) => <button key={name} type="button" className="ui-filter__option" onClick={() => { setBranch(name); setBranchOpen(false); }}>{name}</button>)}
        </DropdownMenu>}
      </div>
      {error && <p className="packager__error" role="alert">{error} <button type="button" onClick={() => setRetry((value) => value + 1)}>Retry</button></p>}
      <Button type="button" className={url ? "mc-button--green" : undefined} disabled={!!url && (!branch || loading || !!error)} onClick={() => url ? onNext(url, branch) : onSkip()}>
        {url ? "Next" : "Skip"}
      </Button>
    </div>
  );
}
