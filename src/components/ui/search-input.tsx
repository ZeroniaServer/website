import { type ComponentProps } from "react";

export default function SearchInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <input {...props} className={`ui-search${className ? ` ${className}` : ""}`} type="search" />
  );
}
