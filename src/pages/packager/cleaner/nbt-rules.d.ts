export interface NbtRule {
  id: string;
  label: string;
  file: string;
  path: string;
  type: string;
  value: number;
}
export const nbtRules: NbtRule[];
export function applyNbtRules(content: Uint8Array, file: string, selected: Set<string>): Uint8Array;
