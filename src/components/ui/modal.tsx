import { type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useEscape } from "../../lib/use-escape";
import { Button } from "./button";
import "./modal.css";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label?: string;
  labelledBy?: string;
  closeLabel?: string;
  panelClassName?: string;
  variant?: "default" | "wide" | "news";
}

export function ModalPanel({
  onClose,
  children,
  label,
  labelledBy,
  closeLabel = "Close",
  panelClassName,
  variant = "default",
}: Omit<ModalProps, "open">) {
  return (
    <div
      className={["modal__panel", panelClassName].filter(Boolean).join(" ")}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      aria-labelledby={labelledBy}
      onClick={(event) => event.stopPropagation()}
    >
      <Button
        type="button"
        className={`modal__close modal__close--${variant}`}
        aria-label={closeLabel}
        onClick={onClose}
      >
        ×
      </Button>
      {children}
    </div>
  );
}

export default function Modal({
  open,
  onClose,
  children,
  variant = "default",
  ...props
}: ModalProps) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className={`modal modal--${variant}`} onClick={onClose}>
      <ModalPanel {...props} variant={variant} onClose={onClose}>
        {children}
      </ModalPanel>
    </div>,
    document.body,
  );
}
