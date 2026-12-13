import { useEffect, useId, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';

export default function DataTable({
  columns = [],
  data = [],
  className = "",
  searchable = false,
  filterKey,
  filterOptions = [],
  pageSize,
  sortable = false,
  searchValue,
  onSearchChange,
  filterValue,
  onFilterChange,
  render,
  emptyLabel,
}) {
  const [internalSearch, setInternalSearch] = useState('');
  const [internalFilter, setInternalFilter] = useState('all');
  const [sort, setSort] = useState({ key: null, direction: 'asc' });
  const [page, setPage] = useState(1);
  const searchId = useId();
  const filterId = useId();

  const search = searchValue ?? internalSearch;
  const activeFilter = filterValue ?? internalFilter;
  const numericPageSize = Number(pageSize);

  const options = useMemo(() => {
    if (!filterKey) return [];
    if (filterOptions.length) {
      return filterOptions.map((option) =>
        typeof option === 'string' ? { value: option, label: option } : option
      );
    }
    return Array.from(new Set(data.map((row) => row[filterKey]).filter((value) => value !== undefined && value !== null && value !== '')))
      .map((value) => ({ value: String(value), label: String(value) }));
  }, [data, filterKey, filterOptions]);

  useEffect(() => {
    setPage(1);
  }, [search, activeFilter, pageSize]);

  const handleSearch = (event) => {
    const nextValue = event.target.value;
    if (onSearchChange) onSearchChange(nextValue);
    else setInternalSearch(nextValue);
  };

  const handleFilter = (event) => {
    const nextValue = event.target.value;
    if (onFilterChange) onFilterChange(nextValue);
    else setInternalFilter(nextValue);
  };

  const handleSort = (column) => {
    if (!sortable || column.sortable === false) return;
    setSort((current) => {
      if (current.key !== column.key) return { key: column.key, direction: 'asc' };
      if (current.direction === 'asc') return { key: column.key, direction: 'desc' };
      return { key: null, direction: 'asc' };
    });
    setPage(1);
  };

  const filteredRows = useMemo(() => {
    const query = String(search || '').trim().toLowerCase();
    const rows = data.filter((row) => {
      const matchesFilter = !filterKey || activeFilter === 'all' || String(row[filterKey] ?? '') === String(activeFilter);
      if (!matchesFilter) return false;
      if (!query) return true;
      return Object.values(row).some((value) =>
        String(value ?? '').toLowerCase().includes(query)
      );
    });

    if (!sort.key) return rows;

    return [...rows].sort((left, right) => {
      const leftValue = left[sort.key];
      const rightValue = right[sort.key];
      if (leftValue === undefined || leftValue === null) return 1;
      if (rightValue === undefined || rightValue === null) return -1;
      const leftNumber = Number(leftValue);
      const rightNumber = Number(rightValue);
      const comparable =
        leftValue !== '' && rightValue !== '' &&
        Number.isFinite(leftNumber) && Number.isFinite(rightNumber);
      const result = comparable
        ? leftNumber - rightNumber
        : String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true, sensitivity: 'base' });
      return sort.direction === 'asc' ? result : -result;
    });
  }, [activeFilter, data, filterKey, search, sort]);

  const hasPagination = Number.isFinite(numericPageSize) && numericPageSize > 0;
  const totalPages = hasPagination ? Math.max(1, Math.ceil(filteredRows.length / numericPageSize)) : 1;

  useEffect(() => {
    setPage((current) => Math.min(current, totalPages));
  }, [totalPages]);

  const currentPage = Math.min(page, totalPages);
  const visibleRows = hasPagination
    ? filteredRows.slice((currentPage - 1) * numericPageSize, currentPage * numericPageSize)
    : filteredRows;
  const showingFrom = filteredRows.length === 0 ? 0 : (currentPage - 1) * numericPageSize + 1;
  const showingTo = Math.min(currentPage * numericPageSize, filteredRows.length);

  return (
    <div className={`rounded-lg border border-gmu-border bg-white shadow-sm ${className}`}>
      {(searchable || filterKey) && (
        <div className="flex flex-col gap-3 border-b border-gmu-border bg-gmu-cream/60 px-4 py-3 sm:flex-row sm:items-center">
          {searchable && (
            <div className="relative min-w-0 flex-1">
              <label htmlFor={searchId} className="sr-only">Search table</label>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gmu-muted" />
              <input
                id={searchId}
                type="search"
                value={search}
                onChange={handleSearch}
                placeholder="Search..."
                className="w-full rounded-md border border-gmu-border bg-white py-2 pl-10 pr-3 text-sm text-gmu-charcoal placeholder:text-gmu-muted focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
              />
            </div>
          )}
          {filterKey && (
            <div className="sm:w-64">
              <label htmlFor={filterId} className="sr-only">Filter table</label>
              <select
                id={filterId}
                value={activeFilter}
                onChange={handleFilter}
                className="w-full rounded-md border border-gmu-border bg-white px-3 py-2 text-sm text-gmu-charcoal focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
              >
                <option value="all">All {filterKey}</option>
                {options.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead className="border-b border-gmu-border bg-gmu-cream">
            <tr>
              {columns.map((column) => {
                const isSorted = sort.key === column.key;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={isSorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gmu-muted"
                  >
                    {sortable && column.sortable !== false ? (
                      <button
                        type="button"
                        onClick={() => handleSort(column)}
                        className="inline-flex items-center gap-1 rounded text-left uppercase tracking-wider hover:text-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/50"
                        aria-label={`Sort by ${column.label}`}
                      >
                        {column.label}
                        {isSorted ? (
                          sort.direction === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-60" />
                        )}
                      </button>
                    ) : (
                      column.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-gmu-border/70">
            {visibleRows.map((row, rowIndex) => (
              <tr key={row.id ?? rowIndex} className="transition-colors hover:bg-gmu-cream/60">
                {columns.map((column) => (
                  <td key={column.key} className="px-4 py-3 text-sm text-gmu-charcoal">
                    {typeof column.render === 'function' ? (
                      column.render(row[column.key], row)
                    ) : typeof render === 'function' ? (
                      render(row, column)
                    ) : (
                      row[column.key]
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-gmu-muted">
                  {emptyLabel || (data.length === 0 ? 'No data available' : 'No matching records found')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {hasPagination && filteredRows.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-gmu-border bg-gmu-cream/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-gmu-muted" aria-live="polite">
            Showing {showingFrom}–{showingTo} of {filteredRows.length}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={currentPage === 1}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gmu-border bg-white text-gmu-charcoal transition-colors hover:bg-gmu-cream disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-gmu-gold/50"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-medium text-gmu-charcoal">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={currentPage === totalPages}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gmu-border bg-white text-gmu-charcoal transition-colors hover:bg-gmu-cream disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-gmu-gold/50"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
