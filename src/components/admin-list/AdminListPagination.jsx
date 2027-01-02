import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function AdminListPagination({ label, currentPage, pageCount, onChange }) {
  if (pageCount <= 1) return null;
  const startPage = Math.max(1, Math.min(currentPage - 2, pageCount - 4));
  const pageNumbers = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) => startPage + index
  );

  return (
    <nav className="admin-list-pagination" aria-label={label}>
      <button
        type="button"
        aria-label="이전 페이지"
        disabled={currentPage === 1}
        onClick={() => onChange(currentPage - 1)}
      >
        <ChevronLeft size={17} aria-hidden="true" />
      </button>
      {pageNumbers.map(number => (
        <button
          key={number}
          type="button"
          aria-current={number === currentPage ? 'page' : undefined}
          aria-label={`${number}페이지`}
          onClick={() => onChange(number)}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        aria-label="다음 페이지"
        disabled={currentPage === pageCount}
        onClick={() => onChange(currentPage + 1)}
      >
        <ChevronRight size={17} aria-hidden="true" />
      </button>
    </nav>
  );
}
