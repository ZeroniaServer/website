import { Button } from "./button";

export default function Pagination({
  page,
  pages,
  onChange,
  className,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  className: string;
}) {
  if (pages <= 1) return null;
  return (
    <div className={className}>
      <Button disabled={page === 0} onClick={() => onChange(page - 1)}>
        Prev
      </Button>
      <span>
        {page + 1} / {pages}
      </span>
      <Button disabled={page >= pages - 1} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </div>
  );
}
