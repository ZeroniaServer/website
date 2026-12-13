import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
const textures = import.meta.glob("../assets/ores/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
const blockSize = 128;

interface Candidate {
  side: number;
  horizontal: number;
  vertical: number;
}

function placeOres(width: number, height: number, contentLeft: number, contentRight: number, candidates: Candidate[], count: number) {
  const positions: { x: number; y: number }[] = [];
  if (width < 1408 || height < blockSize) return positions;
  for (const candidate of candidates) {
    if (positions.length >= count) break;
    const right = candidate.side >= 0.5;
    const min = right ? Math.ceil(contentRight / blockSize) * blockSize : 0;
    const max = Math.floor(((right ? width : contentLeft) - blockSize) / blockSize) * blockSize;
    if (max < min) continue;
    const x = min + Math.floor(candidate.horizontal * ((max - min) / blockSize + 1)) * blockSize;
    const y = Math.floor(candidate.vertical * (Math.floor((height - blockSize) / blockSize) + 1)) * blockSize;
    if (positions.some((other) => Math.abs(other.x - x) < blockSize && Math.abs(other.y - y) < blockSize)) continue;
    positions.push({ x, y });
  }
  return positions;
}

export function useOreBackground(type: string | null, enabled: boolean) {
  const sectionRef = useRef<HTMLElement>(null);
  const [positions, setPositions] = useState<{ x: number; y: number }[]>([]);
  const [random] = useState(() => {
    const roll = Math.random();
    return {
      count: roll < 0.25 ? 0 : roll < 0.55 ? 1 : roll < 0.9 ? 2 : 3,
      candidates: Array.from({ length: 16 }, () => ({ side: Math.random(), horizontal: Math.random(), vertical: Math.random() })),
    };
  });
  const texture = type && type !== "none" ? textures[`../assets/ores/${type}.png`] : undefined;

  useEffect(() => {
    const section = sectionRef.current;
    if (!enabled || !texture || !random.count || !section) {
      setPositions([]);
      return;
    }
    const update = () => {
      const inner = section.querySelector<HTMLElement>(".section__inner");
      if (!inner) return;
      const bounds = section.getBoundingClientRect();
      const content = inner.getBoundingClientRect();
      setPositions(placeOres(section.clientWidth, section.clientHeight, content.left - bounds.left, content.right - bounds.left, random.candidates, random.count));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(section);
    return () => observer.disconnect();
  }, [enabled, texture, random]);

  const layers = useMemo(() => ({
    images: texture && enabled ? positions.map(() => `url("${texture}")`) : [],
    sizes: texture && enabled ? positions.map(() => `${blockSize}px ${blockSize}px`) : [],
    offsets: texture && enabled ? positions.map(({ x, y }) => `${x}px ${y}px`) : [],
    repeats: texture && enabled ? positions.map(() => "no-repeat") : [],
  }), [positions, texture, enabled]);

  function backgroundStyle(field: { backgroundColor: string; backgroundImage: string; backgroundSize: string }): CSSProperties {
    return {
      backgroundColor: field.backgroundColor,
      "--section-texture": [...layers.images, field.backgroundImage].join(", "),
      "--section-texture-size": [...layers.sizes, field.backgroundSize].join(", "),
      "--section-texture-position": [...layers.offsets, "0 0"].join(", "),
      "--section-texture-repeat": [...layers.repeats, "repeat"].join(", "),
    } as CSSProperties;
  }
  return { sectionRef, backgroundStyle };
}
