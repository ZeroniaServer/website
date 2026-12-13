import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useEscape } from "../../lib/use-escape";
import { Button } from "./button";
import "./modal.css";

let scrollLocks = 0;
let previousOverflow = "";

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
      className="modal__dialog"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      aria-labelledby={labelledBy}
    >
      <Button
        type="button"
        className={`modal__close modal__close--${variant}`}
        aria-label={closeLabel}
        onClick={(event) => { event.stopPropagation(); onClose(); }}
      >
        Close (Esc)
      </Button>
      <div className="modal__scroll">
        <div className={["modal__panel", panelClassName].filter(Boolean).join(" ")} onClick={(event) => event.stopPropagation()}>
          {children}
        </div>
      </div>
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
  const [present, setPresent] = useState(open);
  const displayed = open || present;
  const contentRef = useRef(children);
  if (open) contentRef.current = children;

  useEffect(() => {
    if (open) setPresent(true);
  }, [open]);

  useEscape(open, onClose);
  useEffect(() => {
    if (!displayed) return;
    if (scrollLocks++ === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    return () => {
      if (--scrollLocks === 0) document.body.style.overflow = previousOverflow;
    };
  }, [displayed]);
  if (!displayed) return null;
  return createPortal(
    <div
      className={`modal modal--${variant} ${open ? "modal--entering" : "modal--leaving"}`}
      onClick={open ? onClose : undefined}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === "modal-leave" && !open) setPresent(false);
      }}
    >
      <ModalPanel {...props} variant={variant} onClose={onClose}>
        {contentRef.current}
      </ModalPanel>
    </div>,
    document.body,
  );
}
