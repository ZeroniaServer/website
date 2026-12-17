import JSZip from "jszip";

type TreeEntry = { path: string; type: string; mode: string };

export async function downloadGithubResource(
  repository: string,
  branch: string,
  onProgress: (percent: number) => void,
  kind: "resource" | "data" = "resource",
): Promise<File> {
  const api = repository;
  const path = new URL(repository).pathname.replace(/^\/repos\//, "");
  const branchResponse = await fetch(`${api}/branches/${encodeURIComponent(branch)}`);
  if (!branchResponse.ok) throw new Error(`Could not load branch (HTTP ${branchResponse.status}).`);
  const branchInfo = await branchResponse.json() as { commit: { sha: string } };
  const sha = branchInfo.commit.sha;
  const treeResponse = await fetch(`${api}/git/trees/${sha}?recursive=1`);
  if (!treeResponse.ok) throw new Error(`Could not list resource pack files (HTTP ${treeResponse.status}).`);
  const tree = await treeResponse.json() as { truncated: boolean; tree: TreeEntry[] };
  if (tree.truncated) throw new Error("The repository contains too many files to load.");
  const files = tree.tree.filter((entry) => entry.type === "blob" && entry.mode !== "120000");
  if (!files.some((entry) => entry.path === "pack.mcmeta" || (kind === "data" && entry.path.endsWith("/pack.mcmeta"))))
    throw new Error(`This branch does not contain a ${kind === "data" ? "datapack" : "resource pack"}.`);
  const zip = new JSZip();
  let next = 0;
  let completed = 0;
  async function downloadFiles() {
    while (next < files.length) {
      const entry = files[next++];
      const encodedPath = entry.path.split("/").map(encodeURIComponent).join("/");
      const response = await fetch(`https://raw.githubusercontent.com/${path}/${sha}/${encodedPath}`);
      if (!response.ok) throw new Error(`Could not download ${entry.path} (HTTP ${response.status}).`);
      zip.file(entry.path, await response.arrayBuffer());
      completed++;
      onProgress(Math.round(completed / files.length * 90));
    }
  }
  await Promise.all(Array.from({ length: Math.min(16, files.length) }, downloadFiles));
  const blob = await zip.generateAsync({ type: "blob" }, (progress) => onProgress(90 + Math.round(progress.percent / 10)));
  return new File([blob], `${path.split("/").pop()}.zip`, { type: "application/zip" });
}
