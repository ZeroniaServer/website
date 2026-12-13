import type { KeyboardEvent, MouseEvent } from "react";

export function activationHandlers(action: () => void, kind: "button" | "link" = "button") {
  return {
    onClick(event: MouseEvent<HTMLElement>) {
      if (!(event.target as HTMLElement).closest("a")) action();
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      if ((event.target as HTMLElement).closest("a")) return;
      if (event.key !== "Enter" && (kind === "link" || event.key !== " ")) return;
      if (kind === "button") event.preventDefault();
      action();
    },
  };
}
