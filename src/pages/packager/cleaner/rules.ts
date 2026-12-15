export interface CleanupSettings {
  removeScoreboard: boolean;
  removeGenerated: boolean;
  removePoi: boolean;
  copyIcon: boolean;
}

export const defaultCleanupSettings: CleanupSettings = {
  removeScoreboard: true,
  removeGenerated: true,
  removePoi: true,
  copyIcon: true,
};

type Rule = string | RegExp;

export const removableMetadataPatterns = [
  /(?:^|\/)\.[^/]+(?:\/|$)/,
  /\.(?:md|py)$/i,
  /(?:^|\/)(?!license\.txt$)[^/]+\.txt$/i,
  /^datapacks\/(?:spyglass|commands)\.json$/i,
];

const defaultDeleteRules: Rule[] = [
  /^datapack\?\?(?:\/|$)/,
  "advancements/",
  "playerdata/",
  "players/",
  "stats/",
  /^(?:level\.dat_old|session\.lock)$/,
  ...removableMetadataPatterns,
];

export const poiDeleteRule = /^(?:poi|dimensions\/(?:[^/]+\/)+poi)\//;
const emptyFileRules: Rule[] = [
  /^(entities|poi|region)\//,
  /^dimensions\/[^/]+\/[^/]+\/(entities|poi)\//,
  /^dimensions\/(?:[^/]+\/)+region\//,
];

function matches(path: string, rules: Rule[]): boolean {
  return rules.some((rule) =>
    typeof rule === "string" ? path.startsWith(rule) : rule.test(path),
  );
}

export function shouldDeleteWorldPath(
  path: string,
  settings: CleanupSettings,
): boolean {
  if (/^data\/minecraft\/game_rules\.dat$/.test(path)) return false;
  const rules = [...defaultDeleteRules];
  if (settings.removeScoreboard)
    rules.push(/^data\/minecraft\/scoreboard\.dat$/);
  if (settings.removeGenerated) rules.push("generated/");
  if (settings.removePoi) rules.push(poiDeleteRule);
  return matches(path, rules);
}

export function shouldDeleteEmptyFile(
  path: string,
  settings: CleanupSettings,
): boolean {
  return (
    matches(path, emptyFileRules) &&
    (!poiDeleteRule.test(path) || settings.removePoi)
  );
}

export function is64pxPng(bytes: Uint8Array): boolean {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (
    bytes.length < 24 ||
    !signature.every((value, index) => bytes[index] === value)
  )
    return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return (
    view.getUint32(8) === 13 &&
    String.fromCharCode(...bytes.slice(12, 16)) === "IHDR" &&
    view.getUint32(16) === 64 &&
    view.getUint32(20) === 64
  );
}
