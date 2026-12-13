import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./button";
import arrowUrl from "../../assets/sprites/arrow_down.png";

interface DropdownMenuProps {
  classPrefix: string;
  label: ReactNode;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  ariaLabel?: string;
  onMenuMouseLeave?: () => void;
  trigger?: "button" | "plain";
  showArrow?: boolean;
}

export default function DropdownMenu({ classPrefix, label, children, open: controlledOpen, onOpenChange, ariaLabel, onMenuMouseLeave, trigger = "button", showArrow = true }: DropdownMenuProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (value: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(value);
    onOpenChange?.(value);
  };
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>(".ui-filter__toggle, .ui-filter__plain-toggle")?.focus();
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, controlledOpen, onOpenChange]);

  return (
    <div className={`ui-filter ${classPrefix}__filter`} ref={ref}>
      {trigger === "plain" ? (
        <button type="button" className={`ui-filter__plain-toggle ${classPrefix}__filter-toggle`} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={ariaLabel}>
          {label}
          {showArrow && <img className="ui-filter__arrow" src={arrowUrl} alt="" />}
        </button>
      ) : (
        <Button type="button" className={`ui-filter__toggle ${classPrefix}__filter-toggle`} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={ariaLabel}>
          {label}
          {showArrow && <img className="ui-filter__arrow" src={arrowUrl} alt="" />}
        </Button>
      )}
      {open && <div className={`ui-filter__menu ${classPrefix}__filter-menu`} onMouseLeave={onMenuMouseLeave}>{children}</div>}
    </div>
  );
}
