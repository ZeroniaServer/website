import { type ComponentProps, type ReactNode } from "react";

type CheckboxProps = Omit<ComponentProps<"input">, "type" | "children" | "className"> & {
  className?: string;
  children: ReactNode;
};

export default function Checkbox({ className, children, ...inputProps }: CheckboxProps) {
  return (
    <label className={className}>
      <input {...inputProps} type="checkbox" />
      {children}
    </label>
  );
}
