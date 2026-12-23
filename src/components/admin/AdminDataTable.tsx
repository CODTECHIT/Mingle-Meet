import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';

export interface TableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  hideOnMobileCard?: boolean;
}

export interface TableFilterOption {
  label: string;
  value: string;
}

interface AdminDataTableProps<T extends { id: string }> {
  title: string;
  subtitle: string;
  rows: T[];
  columns: TableColumn<T>[];
  searchPlaceholder?: string;
  searchFilter: (row: T, query: string) => boolean;
  filterLabel?: string;
  filterOptions?: TableFilterOption[];
  filterPredicate?: (row: T, selectedFilter: string) => boolean;
  addLabel?: string;
  onAdd?: () => void;
  onView: (row: T) => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  emptyMessage?: string;
  defaultPageSize?: number;
}

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50];

function buildPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function AdminDataTable<T extends { id: string }>({
  title,
  subtitle,
  rows,
  columns,
  searchPlaceholder = 'Search records...',
  searchFilter,
  filterLabel,
  filterOptions,
  filterPredicate,
  addLabel,
  onAdd,
  onView,
  onEdit,
  onDelete,
  emptyMessage = 'No records found matching your criteria.',
  defaultPageSize = 5,
}: AdminDataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [pageSize, setPageSize] = useState<number>(defaultPageSize);
  const [page, setPage] = useState<number>(1);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (selectedFilter !== 'all' && filterPredicate && !filterPredicate(row, selectedFilter)) {
        return false;
      }
      if (q && !searchFilter(row, q)) return false;
      return true;
    });
  }, [rows, query, selectedFilter, filterPredicate, searchFilter]);

  const sortedRows = useMemo(() => {
    if (!sortKey) return filteredRows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || !col.sortValue) return filteredRows;
    const getVal = col.sortValue;
    return [...filteredRows].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [filteredRows, sortKey, sortDir, columns]);

  const totalItems = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const startIdx = (page - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, totalItems);
  const paginatedRows = useMemo(
    () => sortedRows.slice(startIdx, endIdx),
    [sortedRows, startIdx, endIdx]
  );

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <div className="space-y-4">
      {/* Page Title & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        {onAdd && addLabel && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E11D64] hover:bg-[#C8004F] text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] transition-all shadow-xs"
          >
            <Plus size={16} />
            {addLabel}
          </button>
        )}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-md">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full h-10 rounded-lg bg-slate-50 border border-slate-200 pl-9 pr-8 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#E11D64]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setPage(1);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {filterOptions && filterOptions.length > 0 && (
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span className="whitespace-nowrap font-medium">{filterLabel ?? 'Filter'}:</span>
              <select
                value={selectedFilter}
                onChange={(e) => {
                  setSelectedFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-lg bg-slate-50 border border-slate-200 px-3 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-[#E11D64] cursor-pointer"
              >
                <option value="all">All</option>
                {filterOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <span className="text-xs text-slate-500 tabular-nums ml-auto sm:ml-1">
            {totalItems} {totalItems === 1 ? 'record' : 'records'}
          </span>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {paginatedRows.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">{emptyMessage}</p>
            {(query || selectedFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedFilter('all');
                  setPage(1);
                }}
                className="px-4 py-2 rounded-lg bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Structured Data Grid */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[12px] font-semibold text-slate-600">
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className={`py-3 px-4 whitespace-nowrap ${
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                        }`}
                      >
                        {col.sortable && col.sortValue ? (
                          <button
                            type="button"
                            onClick={() => handleSort(col.key)}
                            className={`inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ${
                              col.align === 'right' ? 'flex-row-reverse' : ''
                            }`}
                          >
                            <span>{col.label}</span>
                            {sortKey === col.key ? (
                              sortDir === 'asc' ? (
                                <ArrowUp size={13} className="text-[#E11D64]" />
                              ) : (
                                <ArrowDown size={13} className="text-[#E11D64]" />
                              )
                            ) : (
                              <ArrowUpDown size={12} className="text-slate-400" />
                            )}
                          </button>
                        ) : (
                          col.label
                        )}
                      </th>
                    ))}
                    <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px] text-slate-800">
                  {paginatedRows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => onView(row)}
                      className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                    >
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={`py-2.5 px-4 ${
                            col.align === 'right'
                              ? 'text-right tabular-nums'
                              : col.align === 'center'
                                ? 'text-center'
                                : 'text-left'
                          }`}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                      <td
                        className="py-2.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onView(row)}
                            title="View Details"
                            aria-label="View details"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <Eye size={15} />
                          </button>
                          {onEdit && (
                            <button
                              type="button"
                              onClick={() => onEdit(row)}
                              title="Edit Record"
                              aria-label="Edit record"
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                            >
                              <Pencil size={15} />
                            </button>
                          )}
                          {onDelete && (
                            <button
                              type="button"
                              onClick={() => onDelete(row)}
                              title="Delete Record"
                              aria-label="Delete record"
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Friendly Responsive Stacked List */}
            <div className="md:hidden divide-y divide-slate-200">
              {paginatedRows.map((row) => (
                <div
                  key={row.id}
                  onClick={() => onView(row)}
                  className="p-3.5 space-y-2.5 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="space-y-1.5">
                    {columns
                      .filter((c) => !c.hideOnMobileCard)
                      .map((col, idx) => (
                        <div
                          key={col.key}
                          className={`flex items-start justify-between gap-3 text-xs ${
                            idx === 0 ? 'pb-1.5 border-b border-slate-100' : ''
                          }`}
                        >
                          <span className="text-slate-500 shrink-0">{col.label}</span>
                          <div className="text-right min-w-0 font-medium text-slate-900">
                            {col.render(row)}
                          </div>
                        </div>
                      ))}
                  </div>

                  <div
                    className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onView(row)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-medium text-slate-800 cursor-pointer"
                    >
                      <Eye size={13} /> Details
                    </button>
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(row)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800 cursor-pointer"
                      >
                        <Pencil size={13} /> Edit
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(row)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 cursor-pointer"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Pagination Bar — Rows Per Page Selector + Numbered Pages + Previous / Next */}
        <div className="border-t border-slate-200 bg-slate-50 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Left: Rows per page + range summary */}
          <div className="flex items-center justify-between sm:justify-start gap-3 text-xs text-slate-600">
            <label className="flex items-center gap-2">
              <span className="whitespace-nowrap">Rows per page:</span>
              <select
                aria-label="Records per page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-8 rounded-md bg-white border border-slate-300 px-2 text-xs font-semibold text-slate-800 tabular-nums focus:outline-none focus:border-[#E11D64] cursor-pointer"
              >
                {PAGE_SIZE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
            <span className="tabular-nums text-slate-500 whitespace-nowrap">
              {totalItems === 0
                ? 'Showing 0 of 0'
                : `Showing ${startIdx + 1}–${endIdx} of ${totalItems}`}
            </span>
          </div>

          {/* Right: First / Previous / Page Numbers / Next / Last */}
          <div className="flex items-center justify-center sm:justify-end gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={page <= 1}
              aria-label="First page"
              className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronsLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:text-slate-900 hover:border-slate-300 disabled:opacity-40 disabled:pointer-events-none cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft size={14} />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-1 px-0.5">
              {pageNumbers.map((item, idx) =>
                item === 'ellipsis' ? (
                  <span key={`el-${idx}`} className="px-1.5 text-xs text-slate-400">
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPage(item)}
                    aria-current={page === item ? 'page' : undefined}
                    className={`min-w-[32px] h-8 px-2 rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      page === item
                        ? 'bg-[#E11D64] text-white border border-[#E11D64]'
                        : 'bg-white text-slate-700 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:text-slate-900 hover:border-slate-300 disabled:opacity-40 disabled:pointer-events-none cursor-pointer whitespace-nowrap"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
            <button
              type="button"
              onClick={() => setPage(totalPages)}
              disabled={page >= totalPages}
              aria-label="Last page"
              className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
