import { type ComponentProps } from "react";

export function Button({ className, ...props }: ComponentProps<"button">) {
  return <button {...props} className={["mc-button", className].filter(Boolean).join(" ")} />;
}

export function ButtonLink({ className, ...props }: ComponentProps<"a">) {
  return <a {...props} className={["mc-button", className].filter(Boolean).join(" ")} />;
}

export function DisabledButton({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      className={["mc-button", "mc-button--disabled", className].filter(Boolean).join(" ")}
    />
  );
}
