import type { Change } from "../cleaner/types";
import arrowUrl from "../../../assets/sprites/arrow_down.png";

interface Node {
  name: string;
  path: string;
  children: Map<string, Node>;
  removed: boolean;
  directory: boolean;
  hasRemoved: boolean;
  modified?: string;
}

function buildTree(changes: Change[]): Node {
  const root: Node = {
    name: "",
    path: "",
    children: new Map(),
    removed: false,
    directory: true,
    hasRemoved: false,
  };
  for (const change of changes) {
    const parts = change.path.split("/").filter(Boolean);
    let current = root;
    for (let index = 0; index < parts.length; index++) {
      const name = parts[index];
      const last = index === parts.length - 1;
      let node = current.children.get(name);
      if (!node) {
        node = {
          name,
          path: parts.slice(0, index + 1).join("/"),
          children: new Map(),
          removed: false,
          directory: !last || !!change.directory,
          hasRemoved: false,
        };
        current.children.set(name, node);
      }
      if (last) {
        node.removed = change.removed;
        node.modified = change.modified;
        node.directory ||= !!change.directory;
      }
      current = node;
    }
  }
  function summarize(node: Node): { files: number; removed: number } {
    if (!node.children.size) {
      node.hasRemoved = node.removed;
      return node.directory
        ? { files: 0, removed: 0 }
        : { files: 1, removed: Number(node.removed) };
    }
    let files = 0;
    let removed = 0;
    for (const child of node.children.values()) {
      const result = summarize(child);
      files += result.files;
      removed += result.removed;
      node.hasRemoved ||= child.hasRemoved;
    }
    node.removed ||= files > 0 && files === removed;
    node.hasRemoved ||= node.removed;
    return { files, removed };
  }
  summarize(root);
  return root;
}

function Nodes({ node, depth = 0 }: { node: Node; depth?: number }) {
  const children = [...node.children.values()].sort(
    (a, b) =>
      Number(b.directory) - Number(a.directory) || a.name.localeCompare(b.name),
  );
  return (
    <>
      {children.map((child) =>
        child.directory || child.children.size ? (
          <details
            key={child.path}
            open={depth < 2 && child.hasRemoved ? true : undefined}
          >
            <summary
              className={child.removed ? "packager__removed" : undefined}
            >
              <img className="packager__tree-arrow" src={arrowUrl} alt="" />
              {child.name}
            </summary>
            <div className="packager__tree-children">
              <Nodes node={child} depth={depth + 1} />
            </div>
          </details>
        ) : (
          <div
            key={child.path}
            className={child.removed ? "packager__removed" : undefined}
          >
            {child.name}{child.modified && ` — ${child.modified}`}
          </div>
        ),
      )}
    </>
  );
}

export default function ChangeTree({ changes }: { changes: Change[] }) {
  return (
    <div className="packager__tree" aria-label="World file changes">
      <Nodes node={buildTree(changes)} />
    </div>
  );
}
