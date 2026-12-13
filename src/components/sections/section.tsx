import { type ReactNode, useMemo } from "react";
import { type Pool, fieldTexture, seamTexture } from "../../lib/pixel-texture";
import { useOreBackground } from "../../lib/use-ore-background";
import CustomMarkdown from "../custom-markdown";
import "./section.css";

export const CELL = 8;
const FIELD = 128;

export function fieldStyle(pool: Pool, seed = 7) {
  return {
    backgroundColor: pool[0].color,
    backgroundImage: fieldTexture(pool, FIELD, seed, CELL),
    backgroundSize: `${FIELD * CELL}px ${FIELD * CELL}px`,
  };
}

export const DEEPSLATE: Pool = [
  { color: "#313137", weight: 55 },
  { color: "#2d2d33", weight: 45 },
];

export const DEEPSLATE_LIGHT: Pool = [
  { color: "#3e3e45", weight: 55 },
  { color: "#3a3a41", weight: 45 },
];

interface SectionProps {
  id: string;
  pool: Pool;
  title?: string;
  slug?: string;
  className?: string;
  ore?: string | null;
  children: ReactNode;
}

export default function Section({ id, pool, title, slug, className, ore = "diamond", children }: SectionProps) {
  const { sectionRef, backgroundStyle } = useOreBackground(ore, pool === DEEPSLATE || pool === DEEPSLATE_LIGHT);
  const field = useMemo(() => {
    const seed = [...id].reduce((value, char) => Math.imul(value ^ char.charCodeAt(0), 16777619), 7);
    return fieldStyle(pool, seed);
  }, [id, pool]);
  return (
    <section ref={sectionRef} id={id} className={["section", className].filter(Boolean).join(" ")} style={backgroundStyle(field)}>
      <div className="section__inner">
        {title && (
          <h2 className="section__title">
            <CustomMarkdown text={title} slug={slug} inline />
          </h2>
        )}
        {children}
      </div>
    </section>
  );
}

export function Seam({ above, below }: { above: Pool; below: Pool }) {
  const style = useMemo(
    () => ({
      height: `${CELL}px`,
      backgroundImage: seamTexture(above, below, FIELD, 61, 63, CELL),
      backgroundSize: `${FIELD * CELL}px ${CELL}px`,
    }),
    [above, below],
  );
  return <div className="section__seam" aria-hidden="true" style={style} />;
}
