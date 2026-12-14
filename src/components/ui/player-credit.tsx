import type { ReactNode } from "react";
import PlayerHead from "./player-head";
import "../sections/game/hero.css";

interface PlayerCreditProps {
  name: string;
  resolution?: number;
  className?: string;
  as?: "li" | "span";
  children?: ReactNode;
}

export default function PlayerCredit({
  name,
  resolution = 64,
  className,
  as: Tag = "span",
  children,
}: PlayerCreditProps) {
  return (
    <Tag className={["hero__credit", className].filter(Boolean).join(" ")} tabIndex={0}>
      <PlayerHead name={name} resolution={resolution} loading="lazy" width={40} height={40} />
      <span className="hero__credit-tip pixel-frame">
        <strong>{name}</strong>
        {children}
      </span>
    </Tag>
  );
}
