import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';

/* -------------------------------------------------------------------------- */
/*  Small shared UI building blocks for the /admin console                    */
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
  live: 'pink',
  pending: 'gold',
  processing: 'gold',
  requested: 'gold',
  investigating: 'gold',
  open: 'gold',
  busy: 'gold',
  new: 'blue',
  rejected: 'red',
  failed: 'red',
  cancelled: 'red',
  expired: 'red',
  debit: 'red',
  dismissed: 'gray',
  offline: 'gray',
};

const TONE_CLASS: Record<string, string> = {
  green: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  gold: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
  red: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  pink: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  blue: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  gray: 'bg-white/5 text-slate-300 border-white/10',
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
  size = 36,
}) => {
  const [broken, setBroken] = useState(false);
  return (
    <div
      className="shrink-0 rounded-full overflow-hidden bg-gradient-to-br from-pink-500 to-amber-400 flex items-center justify-center text-xs font-bold text-white"
      style={{ width: size, height: size }}
    >
      {src && !broken ? (
        <img
          src={src}
          alt={name}
          className="w-full h-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        (name || '?').charAt(0).toUpperCase()
      )}
    </div>
  );
};

export const PersonCell: React.FC<{ avatar?: string; name: string; sub?: string }> = ({
  avatar,
  name,
  sub,
}) => (
  <div className="flex items-center gap-3 min-w-[170px]">
    <Avatar src={avatar} name={name} />
    <div className="min-w-0">
      <div className="text-sm font-semibold text-white truncate">{name}</div>
      {sub ? <div className="text-xs text-slate-400 truncate">{sub}</div> : null}
    </div>
  </div>
);

export type Tone = 'green' | 'red' | 'gold' | 'pink';

const BTN_TONE: Record<Tone, string> = {
  green: 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border-emerald-500/30',
  red: 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border-rose-500/30',
  gold: 'bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 border-amber-400/30',
  pink: 'bg-pink-500/15 text-pink-300 hover:bg-pink-500/25 border-pink-500/30',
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

export interface SectionConfig {
  title: string;
  subtitle: string;
  rows: Row[];
  getId: (r: Row) => string;
  cols: Col[];
  search: (r: Row) => string;
  filterBy?: (r: Row) => string;
  filterLabel?: string;
  quick?: QuickAction[];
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
  'w-full rounded-xl bg-[#0B0610] border border-white/10 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-pink-400/70 focus:ring-2 focus:ring-pink-500/20';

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
  const fields = Object.entries(initial).filter(
    ([k, v]) => !k.startsWith('_') && isEditable(v)
  );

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
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-6">
      <div className="w-full sm:max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#14081C] border border-white/10 shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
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
        <div className="overflow-y-auto px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map(([k, v]) => {
            const label = humanize(k);
            const val = draft[k];
            const readOnly = k === 'id' && !isNew;
            if (typeof v === 'boolean') {
              return (
                <label
                  key={k}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#0B0610] border border-white/10 px-3 py-2.5 cursor-pointer"
                >
                  <span className="text-sm text-slate-200">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => set(k, e.target.checked)}
                    className="h-4 w-4 accent-pink-500"
                  />
                </label>
              );
            }
            const wide = Array.isArray(v) || (typeof v === 'string' && v.length > 50);
            return (
              <div key={k} className={wide ? 'sm:col-span-2' : ''}>
                <div className="text-xs font-semibold text-slate-400 mb-1.5">{label}</div>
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
                    rows={4}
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
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-pink-500 to-rose-600 hover:opacity-90 cursor-pointer"
          >
            {isNew ? 'Create' : 'Save changes'}
          </button>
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
  <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 backdrop-blur-sm p-6">
    <div className="w-full max-w-sm rounded-3xl bg-[#14081C] border border-white/10 p-6 text-center shadow-2xl">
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

export const DataSection: React.FC<{ config: SectionConfig }> = ({ config }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState<{ row: Row; isNew: boolean } | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);

  const filterValues = useMemo(() => {
    if (!config.filterBy) return [];
    return Array.from(new Set(config.rows.map((r) => config.filterBy!(r)))).filter(Boolean);
  }, [config]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return config.rows.filter((r) => {
      if (filter !== 'all' && config.filterBy && config.filterBy(r) !== filter) return false;
      return !q || config.search(r).toLowerCase().includes(q);
    });
  }, [config, query, filter]);

  const hasActions = Boolean((config.quick && config.quick.length) || config.onSave || config.onDelete);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <h2 className="text-2xl font-extrabold text-white">{config.title}</h2>
          <p className="text-sm text-slate-400 mt-1 max-w-xl">{config.subtitle}</p>
        </div>
        {config.template ? (
          <button
            type="button"
            onClick={() => setEditing({ row: config.template!(), isNew: true })}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-pink-500 to-rose-600 hover:opacity-90 cursor-pointer shadow-lg shadow-pink-900/30"
          >
            <Plus size={16} />
            {config.addLabel ?? 'Add new'}
          </button>
        ) : null}
      </div>

      <div className="flex flex-col lg:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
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
                onClick={() => setFilter(f)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold capitalize border cursor-pointer transition-colors ${
                  filter === f
                    ? 'bg-pink-500 text-white border-pink-400'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                }`}
              >
                {f.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#120818] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-white/[0.03] border-b border-white/10">
                {config.cols.map((c) => (
                  <th
                    key={c.label}
                    className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap"
                  >
                    {c.label}
                  </th>
                ))}
                {hasActions ? (
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 text-right">
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr
                  key={config.getId(r)}
                  className="border-b border-white/5 last:border-0 hover:bg-white/[0.03] transition-colors"
                >
                  {config.cols.map((c) => (
                    <td key={c.label} className="px-4 py-3 text-sm text-slate-200 align-middle">
                      {c.render(r)}
                    </td>
                  ))}
                  {hasActions ? (
                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        {(config.quick ?? [])
                          .filter((a) => !a.show || a.show(r))
                          .map((a) => (
                            <button
                              key={a.label}
                              type="button"
                              onClick={() => a.run(r)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${BTN_TONE[a.tone]}`}
                            >
                              {a.label}
                            </button>
                          ))}
                        <button
                          type="button"
                          title="Edit"
                          onClick={() => setEditing({ row: r, isNew: false })}
                          className="p-2 rounded-lg text-slate-300 bg-white/5 hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          <Pencil size={15} />
                        </button>
                        {config.onDelete ? (
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => setDeleting(r)}
                            className="p-2 rounded-lg text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visible.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-400">
            {config.emptyText ?? 'Nothing to show here yet.'}
          </div>
        ) : null}
      </div>
      <div className="mt-3 text-xs text-slate-500">
        Showing {visible.length} of {config.rows.length}
      </div>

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
