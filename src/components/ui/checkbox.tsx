import { type ComponentProps, type ReactNode } from "react";

type CheckboxProps = Omit<ComponentProps<"input">, "type" | "children" | "className"> & {
  className?: string;
  children: ReactNode;
  variant?: "default" | "delete";
};

export default function Checkbox({ className, children, variant = "default", ...inputProps }: CheckboxProps) {
  return (
    <label className={[className, variant === "delete" && "ui-checkbox--delete"].filter(Boolean).join(" ")}>
      <input {...inputProps} type="checkbox" className={variant === "delete" ? "ui-checkbox__delete" : undefined} />
      {children}
    </label>
  );
}
