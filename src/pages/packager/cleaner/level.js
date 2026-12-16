import { NbtFile, NbtLong } from "deepslate/nbt";

export function updateLastPlayed(content) {
  const level = NbtFile.read(content);
  if (!level.root.hasCompound("Data"))
    throw new Error("Invalid level.dat: missing Data compound.");
  level.root.getCompound("Data").set("LastPlayed", new NbtLong(4102444800000n));
  return level.write();
}
