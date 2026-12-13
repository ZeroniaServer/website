import { useEffect, useRef, useState, type ReactNode } from "react";

interface FilterMenuProps {
  classPrefix: string;
  label: ReactNode;
  children: ReactNode;
}

export default function FilterMenu({ classPrefix, label, children }: FilterMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div className={`ui-filter ${classPrefix}__filter`} ref={ref}>
      <button
        type="button"
        className={`ui-filter__toggle ${classPrefix}__filter-toggle`}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        {label}
      </button>
      {open && <div className={`ui-filter__menu ${classPrefix}__filter-menu`}>{children}</div>}
    </div>
  );
}
