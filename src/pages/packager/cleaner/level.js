import { NbtCompound, NbtFile, NbtList, NbtLong, NbtString } from "deepslate/nbt";

export function updateLevelMetadata(content) {
  const level = NbtFile.read(content);
  if (!level.root.hasCompound("Data"))
    throw new Error("Invalid level.dat: missing Data compound.");
  const data = level.root.getCompound("Data");
  data.set("LastPlayed", new NbtLong(4102444800000n));
  const datapacks = data.hasCompound("DataPacks")
    ? data.getCompound("DataPacks")
    : new NbtCompound();
  datapacks.set("Enabled", new NbtList([new NbtString("vanilla")]));
  data.set("DataPacks", datapacks);
  return level.write();
}
