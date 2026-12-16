import { NbtByte, NbtFile } from "deepslate/nbt";
import rules from "./nbt-rules.json" with { type: "json" };

export { rules as nbtRules };

export function applyNbtRules(content, file, selected) {
  const matching = rules.filter((rule) => rule.file === file && selected.has(rule.id));
  if (!matching.length) return content;
  const nbt = NbtFile.read(content);
  for (const rule of matching) {
    const parts = rule.path.split(".");
    const key = parts.pop();
    let compound = nbt.root;
    for (const part of parts) {
      if (!compound.hasCompound(part)) throw new Error(`NBT rule ${rule.label}: missing compound ${part} in ${file}.`);
      compound = compound.getCompound(part);
    }
    if (rule.type !== "byte") throw new Error(`Unsupported NBT type: ${rule.type}`);
    compound.set(key, new NbtByte(rule.value));
  }
  return nbt.write();
}
