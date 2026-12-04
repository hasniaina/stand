type ListPaginationProps = {
  total: number;
  offset: number;
  limit: number;
  onPageChange: (offset: number) => void;
};

export function ListPagination({ total, offset, limit, onPageChange }: ListPaginationProps) {
  const firstItem = total === 0 ? 0 : offset + 1;
  const lastItem = Math.min(offset + limit, total);

  return (
    <nav className="list-pagination" aria-label="Pagination">
      <span>{firstItem}–{lastItem} sur {total}</span>
      <div>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(0, offset - limit))}
          disabled={offset === 0}
        >
          Précédent
        </button>
        <button
          type="button"
          onClick={() => onPageChange(offset + limit)}
          disabled={offset + limit >= total}
        >
          Suivant
        </button>
      </div>
    </nav>
  );
}
