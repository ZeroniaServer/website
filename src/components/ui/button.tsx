import { type ComponentProps } from "react";

export function Button({ className, children, ...props }: ComponentProps<"button">) {
  return <button {...props} className={["mc-button", className].filter(Boolean).join(" ")}><span className="mc-button__content">{children}</span></button>;
}

export function ButtonLink({ className, children, ...props }: ComponentProps<"a">) {
  return <a {...props} className={["mc-button", className].filter(Boolean).join(" ")}><span className="mc-button__content">{children}</span></a>;
}

export function DisabledButton({ className, children, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      className={["mc-button", "mc-button--disabled", className].filter(Boolean).join(" ")}
    ><span className="mc-button__content">{children}</span></span>
  );
}
