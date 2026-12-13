import { type ComponentProps } from "react";

interface PlayerHeadProps extends Omit<ComponentProps<"img">, "src"> {
  name: string;
  resolution: number;
}

export default function PlayerHead({ name, resolution, alt = name, ...props }: PlayerHeadProps) {
  return (
    <img
      {...props}
      src={`https://minotar.net/helm/${encodeURIComponent(name)}/${resolution}`}
      alt={alt}
    />
  );
}
