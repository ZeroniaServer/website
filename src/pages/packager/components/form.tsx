import Checkbox from "../../../components/ui/checkbox";
import { Button } from "../../../components/ui/button";
import { toSmallCaps } from "../../../lib/text";

export default function SelectionStep({
  title,
  items,
  selected,
  onChange,
  onNext,
  label = (item) => item,
  fixed,
}: {
  title: string;
  items: string[];
  selected: Set<string>;
  onChange: (value: Set<string>) => void;
  onNext: () => void;
  label?: (item: string) => string;
  fixed?: string;
}) {
  return (
    <div className="packager__selection">
      <h2 aria-label={title}>{toSmallCaps(title)}</h2>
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
              variant="delete"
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
      <Button type="button" className="mc-button--green" onClick={onNext}>
        Next
      </Button>
    </div>
  );
}
