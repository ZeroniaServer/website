import Checkbox from "../../../components/ui/checkbox";
import { Button } from "../../../components/ui/button";
import type { ReactNode } from "react";

export function FormStep({ title, children, onNext, onReupload }: {
  title: string;
  children: ReactNode;
  onNext: () => void;
  onReupload?: () => void;
}) {
  return (
    <div className="packager__selection">
      <h2 className="small-caps">{title}</h2>
      {children}
      <Button type="button" className="mc-button--green" onClick={onNext}>
        Next
      </Button>
      {onReupload && <Button type="button" className="packager__reupload" onClick={onReupload}>Reupload</Button>}
    </div>
  );
}

export default function SelectionStep({
  title,
  items,
  selected,
  onChange,
  onNext,
  label = (item) => item,
  fixed,
  variant = "delete",
  onReupload,
}: {
  title: string;
  items: string[];
  selected: Set<string>;
  onChange: (value: Set<string>) => void;
  onNext: () => void;
  label?: (item: string) => string;
  fixed?: string;
  variant?: "default" | "delete";
  onReupload?: () => void;
}) {
  return (
    <FormStep title={title} onNext={onNext} onReupload={onReupload}>
      <div className="packager__selection-list">
        {items.map((item) =>
          item === fixed ? (
            <div
              key={item}
              className="packager__selection-row"
              aria-label={`${item} is always kept`}
            >
              <span className="packager__selection-name" title={label(item)}>
                {label(item)}
              </span>
            </div>
          ) : (
            <Checkbox
              key={item}
              variant={variant}
              className="packager__selection-row"
              checked={selected.has(item)}
              onChange={(event) => {
                const next = new Set(selected);
                if (event.target.checked) next.add(item);
                else next.delete(item);
                onChange(next);
              }}
            >
              <span className="packager__selection-name" title={label(item)}>
                {label(item)}
              </span>
            </Checkbox>
          ),
        )}
      </div>
    </FormStep>
  );
}
