import { NbtCompound, NbtFile, NbtList, NbtLong, NbtString } from "deepslate/nbt";

export function readLevelName(content) {
  const level = NbtFile.read(content);
  if (!level.root.hasCompound("Data"))
    throw new Error("Invalid level.dat: missing Data compound.");
  return level.root.getCompound("Data").getString("LevelName");
}

export function updateLevelMetadata(content, worldName, enabledPacks) {
  const level = NbtFile.read(content);
  if (!level.root.hasCompound("Data"))
    throw new Error("Invalid level.dat: missing Data compound.");
  const data = level.root.getCompound("Data");
  if (worldName.trim())
    data.set("LevelName", new NbtString(worldName));
  data.set("LastPlayed", new NbtLong(4102444800000n));
  const datapacks = data.hasCompound("DataPacks")
    ? data.getCompound("DataPacks")
    : new NbtCompound();
  datapacks.set("Enabled", new NbtList([
    new NbtString("vanilla"),
    ...(enabledPacks ?? []).map((pack) => new NbtString(`file/${pack}`)),
  ]));
  if (enabledPacks) datapacks.set("Disabled", new NbtList());
  data.set("DataPacks", datapacks);
  return level.write();
}
