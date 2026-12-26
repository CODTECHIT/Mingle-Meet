import React, { useMemo, useState } from 'react';
import { Download, Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';

/* -------------------------------------------------------------------------- */
/*  Shared UI building blocks for the /admin console                          */
/* -------------------------------------------------------------------------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

export const fmtInr = (n: number | undefined): string =>
  '₹' + Math.round(n ?? 0).toLocaleString('en-IN');

export const fmtDate = (iso: string | undefined): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const DateTimeCell: React.FC<{ iso?: string; label?: string; time?: string }> = ({
  iso,
  label,
  time,
}) => {
  let dateLine = '';
  let timeLine = time ?? '';

  if (label && label.includes(',')) {
    const idx = label.indexOf(',');
    dateLine = label.slice(0, idx).trim();
    if (!timeLine) timeLine = label.slice(idx + 1).trim();
  } else if (iso) {
    const d = new Date(iso);
    if (!Number.isNaN(d.getTime())) {
      dateLine = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      if (!timeLine) {
        timeLine = d
          .toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
          .toUpperCase();
      }
    } else {
      dateLine = iso;
    }
  } else if (label) {
    dateLine = label;
  }

  if (!dateLine) return <span>—</span>;

  return (
    <div className="inline-flex flex-col items-center leading-tight">
      <span className="whitespace-nowrap text-xs font-semibold text-white">{dateLine}</span>
      {timeLine ? (
        <span className="whitespace-nowrap text-[11px] text-[#D9C9D0] mt-0.5">{timeLine}</span>
      ) : null}
    </div>
  );
};

export const clean = (r: Row): Row => {
  const out: Row = {};
  Object.keys(r).forEach((k) => {
    if (!k.startsWith('_')) out[k] = r[k];
  });
  return out;
};

export const humanize = (s: string): string =>
  s
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase());

const BADGE_TONES: Record<string, string> = {
  verified: 'green',
  completed: 'green',
  confirmed: 'green',
  active: 'green',
  online: 'green',
  resolved: 'green',
  credit: 'green',
  yes: 'green',
  live: 'pink',
  popular: 'pink',
  pending: 'gold',
  reverification: 'gold',
  processing: 'gold',
  requested: 'gold',
  investigating: 'gold',
  open: 'gold',
  busy: 'gold',
  diamond: 'gold',
  premium: 'gold',
  new: 'blue',
  male: 'blue',
  rejected: 'red',
  failed: 'red',
  cancelled: 'red',
  expired: 'red',
  debit: 'red',
  no: 'red',
  dismissed: 'gray',
  offline: 'gray',
  ended: 'gray',
  free: 'gray',
};

const TONE_CLASS: Record<string, string> = {
  green: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 shadow-[0_0_10px_rgba(16,185,129,0.12)]',
  gold: 'bg-amber-400/15 text-amber-300 border-amber-400/35 shadow-[0_0_10px_rgba(255,201,40,0.12)]',
  red: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  pink: 'bg-pink-500/15 text-pink-300 border-pink-500/35 shadow-[0_0_10px_rgba(255,20,105,0.15)]',
  blue: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  gray: 'bg-white/5 text-slate-300 border-white/15',
};

export const Badge: React.FC<{ value: string; tone?: string }> = ({ value, tone }) => {
  const t = tone ?? BADGE_TONES[String(value).toLowerCase()] ?? 'gray';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize whitespace-nowrap ${TONE_CLASS[t]}`}
    >
      {String(value).replace(/_/g, ' ')}
    </span>
  );
};

export const Avatar: React.FC<{ src?: string; name: string; size?: number }> = ({
  src,
  name,
  size = 38,
}) => {
  const [broken, setBroken] = useState(false);
  return (
    <div
      className="shrink-0 rounded-full overflow-hidden bg-gradient-to-br from-[#FF3D8B] to-[#FFC928] p-[1.5px] flex items-center justify-center text-xs font-bold text-white shadow-[0_0_12px_rgba(255,20,105,0.28)]"
      style={{ width: size, height: size }}
    >
      <div className="w-full h-full rounded-full overflow-hidden bg-[#380923] flex items-center justify-center">
        {src && !broken ? (
          <img
            src={src}
            alt={name}
            className="w-full h-full object-cover object-top"
            onError={() => setBroken(true)}
          />
        ) : (
          (name || '?').charAt(0).toUpperCase()
        )}
      </div>
    </div>
  );
};

export const PersonCell: React.FC<{ avatar?: string; name: string; sub?: string }> = ({
  avatar,
  name,
  sub,
}) => (
  <div className="flex items-center gap-2.5 min-w-[130px]">
    <Avatar src={avatar} name={name} size={32} />
    <div className="min-w-0">
      <div className="text-xs sm:text-sm font-bold text-white truncate">{name}</div>
      {sub ? <div className="text-[11px] text-[#D9C9D0] truncate">{sub}</div> : null}
    </div>
  </div>
);

export type Tone = 'green' | 'red' | 'gold' | 'pink';

const BTN_TONE: Record<Tone, string> = {
  green: 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border-emerald-500/35',
  red: 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border-rose-500/35',
  gold: 'bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 border-amber-400/35',
  pink: 'bg-pink-500/15 text-pink-300 hover:bg-pink-500/25 border-pink-500/35',
};

export interface QuickAction {
  label: string;
  tone: Tone;
  show?: (r: Row) => boolean;
  run: (r: Row) => void;
}

export interface Col {
  label: string;
  render: (r: Row) => React.ReactNode;
}

export interface SummaryPill {
  label: string;
  value: string | number;
  tone?: 'pink' | 'gold' | 'green' | 'red';
}

export interface SectionConfig {
  title: string;
  subtitle: string;
  rows: Row[];
  getId: (r: Row) => string;
  cols: Col[];
  search: (r: Row) => string;
  filterBy?: (r: Row) => string;
  summary?: SummaryPill[];
  quick?: QuickAction[];
  modalActions?: QuickAction[];
  onSave: (r: Row, isNew: boolean) => void;
  onDelete?: (r: Row) => void;
  selects?: Record<string, string[]>;
  template?: () => Row;
  addLabel?: string;
  emptyText?: string;
}

/* ------------------------------ Edit modal -------------------------------- */

const isEditable = (v: unknown): boolean =>
  typeof v === 'string' ||
  typeof v === 'number' ||
  typeof v === 'boolean' ||
  (Array.isArray(v) && v.every((x) => typeof x === 'string'));

const inputCls =
  'w-full rounded-xl bg-[#2E071D] border border-[#8A1A4C]/55 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF3D8B] focus:ring-2 focus:ring-pink-500/20';

const EditModal: React.FC<{
  title: string;
  initial: Row;
  isNew: boolean;
  selects: Record<string, string[]>;
  onSave: (r: Row) => void;
  onClose: () => void;
}> = ({ title, initial, isNew, selects, onSave, onClose }) => {
  const [draft, setDraft] = useState<Row>(() => ({ ...initial }));
  const [error, setError] = useState('');
  const fields = Object.entries(initial).filter(([k, v]) => {
    if (k.startsWith('_')) return false;
    if ((k === 'id' || k === 'userId') && !isNew) return false;
    return isEditable(v);
  });

  const set = (k: string, v: unknown) => setDraft((d) => ({ ...d, [k]: v }));

  const submit = () => {
    const nameKey = ['fullName', 'name', 'title'].find((k) => k in initial);
    if (nameKey && !String(draft[nameKey] ?? '').trim()) {
      setError(`${humanize(nameKey)} is required.`);
      return;
    }
    const out: Row = { ...draft };
    Object.keys(out).forEach((k) => {
      if (Array.isArray(out[k])) out[k] = (out[k] as string[]).map((s) => s.trim()).filter(Boolean);
    });
    onSave(out);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#1B0410]/65 backdrop-blur-md p-0 sm:p-6">
      <div className="w-full sm:max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl mingle-panel-pink light-streak-top light-streak-bottom overflow-hidden">
        <div className="mingle-banner-silk flex items-center justify-between px-6 py-4 border-b border-[#FF2D7A]/40">
          <h3 className="text-lg font-bold text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto overflow-x-hidden px-5 sm:px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4 min-w-0">
          {fields.map(([k, v]) => {
            const label = humanize(k);
            const val = draft[k];
            const readOnly = (k === 'id' || k === 'userId') && !isNew;
            if (typeof v === 'boolean') {
              return (
                <label
                  key={k}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#2E071D] border border-[#8A1A4C]/55 px-3.5 py-2.5 cursor-pointer"
                >
                  <span className="text-sm text-slate-200">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => set(k, e.target.checked)}
                    className="h-4 w-4 accent-[#FF1469]"
                  />
                </label>
              );
            }
            const wide = Array.isArray(v) || (typeof v === 'string' && v.length > 50);
            return (
              <div key={k} className={wide ? 'sm:col-span-2' : ''}>
                <div className="text-xs font-semibold text-amber-200/80 mb-1.5">{label}</div>
                {selects[k] ? (
                  <select
                    value={String(val ?? '')}
                    onChange={(e) => set(k, e.target.value)}
                    className={inputCls}
                  >
                    {selects[k].map((o) => (
                      <option key={o} value={o}>
                        {humanize(o)}
                      </option>
                    ))}
                  </select>
                ) : Array.isArray(v) ? (
                  <textarea
                    rows={3}
                    value={(val as string[]).join('\n')}
                    onChange={(e) => set(k, e.target.value.split('\n'))}
                    className={inputCls}
                    placeholder="One item per line"
                  />
                ) : typeof v === 'number' ? (
                  <input
                    type="number"
                    value={val as number}
                    onChange={(e) => set(k, e.target.value === '' ? 0 : Number(e.target.value))}
                    className={inputCls}
                  />
                ) : wide ? (
                  <textarea
                    rows={3}
                    value={String(val ?? '')}
                    onChange={(e) => set(k, e.target.value)}
                    className={inputCls}
                  />
                ) : (
                  <input
                    type="text"
                    value={String(val ?? '')}
                    disabled={readOnly}
                    onChange={(e) => set(k, e.target.value)}
                    className={`${inputCls} ${readOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                  />
                )}
              </div>
            );
          })}
        </div>
        {error ? <div className="px-6 pb-2 text-sm text-rose-300">{error}</div> : null}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-300 bg-white/5 hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#FF3D8B] to-[#C8004F] hover:opacity-90 cursor-pointer shadow-[0_0_20px_rgba(255,20,105,0.35)]"
          >
            {isNew ? 'Create' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------------------- Detail modal -------------------------------- */

const DetailModal: React.FC<{
  title: string;
  row: Row;
  actions?: QuickAction[];
  onClose: () => void;
  onEdit: () => void;
}> = ({
  title,
  row,
  actions,
  onClose,
  onEdit,
}) => {
  const entries = Object.entries(row).filter(([k]) => !k.startsWith('_'));
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#1B0410]/65 backdrop-blur-md p-0 sm:p-6">
      <div className="w-full sm:max-w-xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl mingle-panel-gold light-streak-top light-streak-bottom overflow-hidden">
        <div className="mingle-banner-silk flex items-center justify-between px-6 py-4 border-b border-[#FF2D7A]/40">
          <h3 className="text-lg font-bold text-white">{title} Details</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto overflow-x-hidden px-5 sm:px-6 py-4 divide-y divide-white/5 min-w-0">
          {entries.map(([k, v]) => (
            <div key={k} className="py-2.5 flex items-start justify-between gap-4 text-sm min-w-0">
              <span className="text-slate-400 font-medium shrink-0 max-w-[40%]">{humanize(k)}</span>
              <span className="flex-1 min-w-0 text-white text-right [overflow-wrap:anywhere]">
                {typeof v === 'string' && (k.toLowerCase().includes('avatar') || k.toLowerCase().endsWith('url')) && (v.startsWith('/') || v.startsWith('http')) ? (
                  <span className="inline-flex flex-col items-end gap-1.5 max-w-full">
                    <img
                      src={v}
                      alt={humanize(k)}
                      className="w-10 h-10 rounded-full object-cover border border-[#FF4D97]/60"
                    />
                    <span className="text-[11px] text-[#D9C9D0] break-all leading-snug">{v}</span>
                  </span>
                ) : Array.isArray(v)
                  ? v.length === 0
                    ? '—'
                    : typeof v[0] === 'object'
                      ? `${v.length} items`
                      : (
                        <ul className="space-y-1 text-right">
                          {v.map((item, idx) => (
                            <li key={idx} className="text-xs text-[#FFE36B]">
                              ✓ {String(item)}
                            </li>
                          ))}
                        </ul>
                      )
                  : typeof v === 'boolean'
                    ? v
                      ? 'Yes'
                      : 'No'
                    : String(v ?? '—')}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            {(actions ?? [])
              .filter((a) => !a.show || a.show(row))
              .map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => a.run(row)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${BTN_TONE[a.tone]}`}
                >
                  {a.label}
                </button>
              ))}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-300 bg-white/5 hover:bg-white/10 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={onEdit}
              className="px-4 py-2 rounded-xl text-sm font-bold text-[#380923] bg-gradient-to-r from-[#FFE36B] to-[#F5A300] cursor-pointer"
            >
              Edit Record
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------------------- Confirm dialog ------------------------------ */

export const ConfirmDialog: React.FC<{
  message: string;
  onConfirm: () => void;
  onClose: () => void;
}> = ({ message, onConfirm, onClose }) => (
  <div className="fixed inset-0 z-[75] flex items-center justify-center bg-[#1B0410]/65 backdrop-blur-md p-6">
    <div className="w-full max-w-sm rounded-3xl mingle-panel-pink light-streak-top light-streak-bottom p-6 text-center">
      <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-300">
        <Trash2 size={22} />
      </div>
      <h3 className="text-lg font-bold text-white mb-1">Are you sure?</h3>
      <p className="text-sm text-slate-400 mb-6">{message}</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-200 bg-white/5 hover:bg-white/10 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-500 cursor-pointer"
        >
          Delete
        </button>
      </div>
    </div>
  </div>
);

/* ----------------------------- Data section ------------------------------- */

const PILL_TONE: Record<string, string> = {
  pink: 'border-[#FF3D8B]/40 bg-[#250819]/80 text-pink-200',
  gold: 'border-[#FFC928]/40 bg-[#211508]/80 text-amber-200',
  green: 'border-emerald-500/40 bg-[#0A2217]/80 text-emerald-200',
  red: 'border-rose-500/40 bg-[#2A0B12]/80 text-rose-200',
};

export const DataSection: React.FC<{ config: SectionConfig }> = ({ config }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<{ row: Row; isNew: boolean } | null>(null);
  const [viewing, setViewing] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const pageSize = 8;

  const filterValues = useMemo(() => {
    if (!config.filterBy) return [];
    return Array.from(new Set(config.rows.map((r) => config.filterBy!(r)))).filter(Boolean);
  }, [config]);

  const filterCounts = useMemo(() => {
    const map: Record<string, number> = { all: config.rows.length };
    if (config.filterBy) {
      config.rows.forEach((r) => {
        const k = config.filterBy!(r);
        map[k] = (map[k] ?? 0) + 1;
      });
    }
    return map;
  }, [config]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return config.rows.filter((r) => {
      if (filter !== 'all' && config.filterBy && config.filterBy(r) !== filter) return false;
      return !q || config.search(r).toLowerCase().includes(q);
    });
  }, [config, query, filter]);

  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = visible.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportCsv = () => {
    if (visible.length === 0) return;
    const cleaned = visible.map((r) => clean(r));
    const keys = Object.keys(cleaned[0]).filter((k) => typeof cleaned[0][k] !== 'object');
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [
      keys.join(','),
      ...cleaned.map((row) => keys.map((k) => esc(row[k])).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">{config.title}</h2>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">{config.subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          {config.template ? (
            <button
              type="button"
              onClick={() => setEditing({ row: config.template!(), isNew: true })}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#FF3D8B] to-[#C8004F] hover:opacity-90 cursor-pointer shadow-[0_0_24px_rgba(255,20,105,0.35)]"
            >
              <Plus size={16} />
              {config.addLabel ?? 'Add new'}
            </button>
          ) : null}
        </div>
      </div>

      {config.summary && config.summary.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {config.summary.map((s) => (
            <div
              key={s.label}
              className={`rounded-2xl border px-4 py-3 ${PILL_TONE[s.tone ?? 'pink']}`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                {s.label}
              </div>
              <div className="text-xl font-extrabold text-white mt-0.5">{s.value}</div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pink-300/70" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${config.title.toLowerCase()}…`}
            className={`${inputCls} pl-10`}
          />
        </div>
        {filterValues.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2">
            {['all', ...filterValues].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setFilter(f);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-full text-xs font-bold capitalize border cursor-pointer transition-all ${
                  filter === f
                    ? 'mingle-chip-active text-white'
                    : 'mingle-chip-idle text-[#F1DDE6] hover:border-[#FF4D97]'
                }`}
              >
                {f.replace(/_/g, ' ')} ({filterCounts[f] ?? 0})
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl overflow-hidden">
        <div className="overflow-x-auto bg-[#2E071D]/65">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/95 text-[#FFE36B] text-xs font-bold border-b border-[#FF4D97]/40">
                {config.cols.map((c) => (
                  <th
                    key={c.label}
                    className="px-3 py-3.5 sm:px-4 sm:py-4 uppercase tracking-wider text-center whitespace-nowrap"
                  >
                    {c.label}
                  </th>
                ))}
                <th className="px-3 py-3.5 sm:px-4 sm:py-4 uppercase tracking-wider text-center whitespace-nowrap">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/25">
              {pagedRows.map((r) => (
                <tr
                  key={config.getId(r)}
                  className="hover:bg-[#FF1469]/10 transition-colors"
                >
                  {config.cols.map((c) => (
                    <td
                      key={c.label}
                      className="px-3 py-3 sm:px-4 sm:py-3.5 text-xs sm:text-sm text-[#F1DDE6] align-middle max-w-[200px] whitespace-normal break-words"
                    >
                      {c.render(r)}
                    </td>
                  ))}
                  <td className="px-3 py-3 sm:px-4 sm:py-3.5 align-middle">
                    <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewing(r)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold text-white mingle-btn-pink cursor-pointer"
                      >
                        View
                      </button>
                      {(() => {
                        const rowQuick = (config.quick ?? []).filter((a) => !a.show || a.show(r));
                        if (rowQuick.length === 0) return null;
                        return (
                          <select
                            aria-label="Row actions"
                            value=""
                            onChange={(e) => {
                              const idx = Number(e.target.value);
                              if (!Number.isNaN(idx) && rowQuick[idx]) {
                                rowQuick[idx].run(r);
                              }
                            }}
                            className="w-[104px] rounded-full bg-[#240614] border border-[#FF4D97]/55 px-2.5 py-1.5 text-[11px] font-bold text-[#FFE36B] focus:outline-none focus:border-[#FFC928] cursor-pointer"
                          >
                            <option value="">Actions ▾</option>
                            {rowQuick.map((a, idx) => (
                              <option key={a.label} value={idx}>
                                {a.label}
                              </option>
                            ))}
                          </select>
                        );
                      })()}
                      <button
                        type="button"
                        title="Edit"
                        onClick={() => setEditing({ row: r, isNew: false })}
                        className="p-1.5 rounded-full text-amber-200 bg-amber-400/15 hover:bg-amber-400/25 cursor-pointer"
                      >
                        <Pencil size={13} />
                      </button>
                      {config.onDelete ? (
                        <button
                          type="button"
                          title="Delete"
                          onClick={() => setDeleting(r)}
                          className="p-1.5 rounded-full text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visible.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#D9C9D0]">
            {config.emptyText ?? 'Nothing to show here yet.'}
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#D9C9D0]">
        <div>
          Showing <span className="font-semibold text-white">{pagedRows.length}</span> of{' '}
          <span className="font-semibold text-white">{visible.length}</span> matching records
        </div>
        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-full bg-[#2E071D] border border-[#FF4D97]/45 text-white font-bold disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`w-7 h-7 rounded-full font-bold cursor-pointer ${
                  p === safePage
                    ? 'mingle-btn-pink text-white'
                    : 'bg-[#2E071D] border border-[#FF4D97]/35 text-[#D9C9D0]'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded-full bg-[#2E071D] border border-[#FF4D97]/45 text-white font-bold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {viewing ? (
        <DetailModal
          title={config.title}
          row={config.rows.find((r) => config.getId(r) === config.getId(viewing)) ?? viewing}
          actions={config.modalActions}
          onClose={() => setViewing(null)}
          onEdit={() => {
            const target = config.rows.find((r) => config.getId(r) === config.getId(viewing)) ?? viewing;
            setViewing(null);
            setEditing({ row: target, isNew: false });
          }}
        />
      ) : null}
      {editing ? (
        <EditModal
          title={editing.isNew ? (config.addLabel ?? 'Add new') : `Edit ${config.title}`}
          initial={editing.row}
          isNew={editing.isNew}
          selects={config.selects ?? {}}
          onClose={() => setEditing(null)}
          onSave={(r) => {
            config.onSave(r, editing.isNew);
            setEditing(null);
          }}
        />
      ) : null}
      {deleting && config.onDelete ? (
        <ConfirmDialog
          message="This permanently removes the record from the platform."
          onConfirm={() => config.onDelete!(deleting)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  );
};
