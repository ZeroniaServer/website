export function findAsset(assets: Record<string, string>, name: string): string {
  return Object.entries(assets).find(([path]) => path.endsWith(`/${name}`))?.[1] ?? "";
}
