export type Pool = { color: string; weight: number }[];

export const POOLS: Record<string, Pool> = {
  grass: [
    { color: "#48a72c", weight: 34 },
    { color: "#57c136", weight: 33 },
    { color: "#6bce4dff", weight: 33 },
  ],
  dirt: [
    { color: "#704f31ff", weight: 75 },
    { color: "#6b4a2c", weight: 15 },
    { color: "#815a36ff", weight: 10 },
  ],
  stone: [
    { color: "#8c8c8c", weight: 70 },
    { color: "#888888ff", weight: 30 },
  ],
  snow: [
    { color: "#e9f1fc", weight: 84 },
    { color: "#dee7f7ff", weight: 16 },
  ],
  ice: [
    { color: "#a6cdf2", weight: 80 },
    { color: "#b4d6f4ff", weight: 10 },
    { color: "#c1ddf9ff", weight: 10 },
  ],
  sand: [
    { color: "#edcb80ff", weight: 30 },
    { color: "#e1c37dff", weight: 70 },
  ],
  jungleDirt: [
    { color: "#b06a35ff", weight: 75 },
    { color: "#a46230ff", weight: 15 },
    { color: "#985a2cff", weight: 10 },
  ],
  nightMud: [
    { color: "#291f14ff", weight: 70 },
    { color: "#241a0eff", weight: 30 },
  ],
  water: [
    { color: "#3f8fd0", weight: 60 },
    { color: "#2f72b0", weight: 25 },
    { color: "#5aa6e0", weight: 15 },
  ],
  purple: [
    { color: "#b252de", weight: 60 },
    { color: "#a23fd0", weight: 25 },
    { color: "#a850d1", weight: 15 },
  ],
  purple_dark: [
    { color: "#863ea7", weight: 60 },
    { color: "#6e2d8b", weight: 25 },
    { color: "#693283", weight: 15 },
  ],
};

export const WAVE_SHADES = ["#bfe6ff", "#86c6ef", "#479bd8", "#2f72b0"];

export function pick(pool: Pool, r: number): string {
  let t = r * pool.reduce((s, c) => s + c.weight, 0);
  for (const c of pool) if ((t -= c.weight) < 0) return c.color;
  return pool[pool.length - 1].color;
}

const NOISE_X = 4;
const NOISE_Y = 1.4;
function hash2(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(col: number, row: number, seed: number): number {
  const x = col / NOISE_X;
  const y = row / NOISE_Y;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = (x - x0) * (x - x0) * (3 - 2 * (x - x0));
  const fy = (y - y0) * (y - y0) * (3 - 2 * (y - y0));
  const a = hash2(x0, y0, seed);
  const b = hash2(x0 + 1, y0, seed);
  const c = hash2(x0, y0 + 1, seed);
  const d = hash2(x0 + 1, y0 + 1, seed);
  const top = a + (b - a) * fx;
  return top + (c + (d - c) * fx - top) * fy;
}

export function waveOffset(column: number, time: number, amplitude: number, frequency: number, speed: number) {
  const drift = noise(column * 0.7, time * 0.0002, 83) - 0.5;
  const tide = 0.8 * Math.sin(time * speed * 0.3);
  return amplitude * (
    tide +
    Math.sin(column * frequency) * (1.05 + 0.2 * Math.sin(time * speed * 0.65)) +
    0.5 * Math.sin(column * frequency * 1.63) * (0.8 + 0.2 * Math.cos(time * speed * 0.43)) +
    0.7 * drift
  );
}

export function paintWaterColumn(
  context: CanvasRenderingContext2D,
  column: number,
  rows: number,
  surface: number,
  shades: string[],
  foam: boolean,
) {
  let previous = Math.max(0, Math.ceil(surface));
  const last = shades.length - 1;
  for (let index = 0; index <= last; index++) {
    const end = index === last ? rows : Math.ceil(surface + index + 1);
    const next = Math.min(rows, Math.max(previous, end));
    if (next > previous) {
      context.fillStyle = shades[index];
      context.fillRect(column, previous, 1, next - previous);
    }
    previous = next;
  }
  const foamRow = Math.round(surface);
  if (foam && foamRow >= 0 && foamRow < rows) {
    context.fillStyle = shades[0];
    context.fillRect(column, foamRow, 1, 1);
  }
}

export function seamTexture(
  a: Pool,
  b: Pool,
  width: number,
  choiceSeed: number,
  colorSeed: number,
  scale = 1,
): string {
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  for (let x = 0; x < width; x++) {
    ctx.fillStyle =
      noise(x, 0, choiceSeed) < 0.5
        ? pick(a, noise(x, 0, colorSeed))
        : pick(b, noise(x, 0, colorSeed));
    ctx.fillRect(x * scale, 0, scale, scale);
  }
  return `url(${canvas.toDataURL()})`;
}

export function fieldTexture(pool: Pool, size: number, seed: number, scale = 1): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      ctx.fillStyle = pick(pool, noise(x, y, seed));
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return `url(${canvas.toDataURL()})`;
}
