import React, { useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Crown,
  Gift,
  LayoutDashboard,
  Radio,
  Receipt,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { MINGLE_ASSETS } from '../../theme/theme';
import { ADMIN_NAV_GROUPS, AdminSectionId } from './adminTypes';

interface AdminNavPaneProps {
  activeSection: AdminSectionId;
  onSelectSection: (section: AdminSectionId) => void;
  counts: Record<AdminSectionId, number>;
  desktopOpen?: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSwitchToMobile: (role: 'male' | 'female') => void;
  onResetSeed: () => void;
}

function renderSectionIcon(id: AdminSectionId, active: boolean) {
  const cls = active ? 'text-[#E11D64] shrink-0' : 'text-slate-500 shrink-0';
  switch (id) {
    case 'dashboard':
      return <LayoutDashboard size={15} className={cls} />;
    case 'users':
      return <Users size={15} className={cls} />;
    case 'creators':
      return <Sparkles size={15} className={cls} />;
    case 'verifications':
      return <ShieldCheck size={15} className={cls} />;
    case 'live_streams':
      return <Radio size={15} className={cls} />;
    case 'bookings':
      return <Calendar size={15} className={cls} />;
    case 'transactions':
      return <Receipt size={15} className={cls} />;
    case 'payouts':
      return <CreditCard size={15} className={cls} />;
    case 'plans':
      return <Crown size={15} className={cls} />;
    case 'gifts':
      return <Gift size={15} className={cls} />;
    case 'reports':
      return <ShieldAlert size={15} className={cls} />;
    case 'blocks':
      return <Ban size={15} className={cls} />;
  }
}

export const AdminNavPane: React.FC<AdminNavPaneProps> = ({
  activeSection,
  onSelectSection,
  counts,
  desktopOpen = true,
  mobileOpen,
  onCloseMobile,
  onSwitchToMobile,
  onResetSeed,
}) => {
  const [navSearch, setNavSearch] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const filteredGroups = useMemo(() => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return ADMIN_NAV_GROUPS;
    return ADMIN_NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          group.label.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [navSearch]);

  const paneContent = (
    <div className="h-full flex flex-col bg-white border-r border-slate-200 select-none">
      {/* Pane Header — MS Word Navigation Pane Style */}
      <div className="px-4 pt-3.5 pb-3 border-b border-slate-200">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#1A050E] flex items-center justify-center p-1 shrink-0">
              <img
                src={MINGLE_ASSETS.icon}
                alt="Mingle"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-sm font-bold text-slate-900 truncate">Mingle Admin</div>
              <div className="text-[11px] text-slate-500 truncate">Navigation</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation pane"
            className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search Navigation Box (Word-style) */}
        <div className="relative flex items-center">
          <Search size={14} className="absolute left-2.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            placeholder="Search navigation..."
            aria-label="Search navigation pane"
            className="w-full h-9 rounded-lg bg-slate-50 border border-slate-200 pl-8 pr-7 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#E11D64]"
          />
          {navSearch && (
            <button
              type="button"
              onClick={() => setNavSearch('')}
              aria-label="Clear search"
              className="absolute right-2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Hierarchical Outline Tree */}
      <nav aria-label="Admin Navigation Pane" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-2">
        {filteredGroups.length === 0 ? (
          <p className="px-3 py-6 text-xs text-slate-500 text-center">
            No pages match &ldquo;{navSearch}&rdquo;
          </p>
        ) : (
          filteredGroups.map((group) => {
            const isCollapsed = Boolean(collapsedGroups[group.id]) && !navSearch.trim();
            return (
              <div key={group.id} className="space-y-0.5">
                {/* Group Heading Row with Chevron */}
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left text-[12px] font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  {isCollapsed ? (
                    <ChevronRight size={14} className="text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown size={14} className="text-slate-400 shrink-0" />
                  )}
                  <span className="truncate">{group.label}</span>
                </button>

                {/* Indented Tree Children with subtle guide hairline */}
                {!isCollapsed && (
                  <div className="ml-3.5 pl-2.5 border-l border-slate-200 space-y-0.5">
                    {group.items.map((item) => {
                      const active = activeSection === item.id;
                      const count = counts[item.id];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onSelectSection(item.id);
                            onCloseMobile();
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-[12.5px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-rose-50 text-[#C8004F] font-semibold border border-rose-200'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {renderSectionIcon(item.id, active)}
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.id !== 'dashboard' && (
                            <span
                              className={`text-[11px] tabular-nums shrink-0 ${
                                active ? 'text-[#C8004F] font-semibold' : 'text-slate-400'
                              }`}
                            >
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </nav>

      {/* Bottom Quick Launchers & Reset */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/70 space-y-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onSwitchToMobile('male')}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-700 hover:border-amber-400 hover:text-amber-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Smartphone size={13} />
            Male App
          </button>
          <button
            type="button"
            onClick={() => onSwitchToMobile('female')}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-700 hover:border-rose-400 hover:text-[#C8004F] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Smartphone size={13} />
            Creator App
          </button>
        </div>
        <button
          type="button"
          onClick={onResetSeed}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
        >
          <RotateCcw size={12} />
          Restore Default Seed Data
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Collapsible Left Pane */}
      {desktopOpen && (
        <aside className="hidden lg:block w-[272px] shrink-0 h-full">{paneContent}</aside>
      )}

      {/* Mobile / Tablet Slide-Over Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 w-[285px] max-w-[85vw] h-full shadow-2xl">
            {paneContent}
          </aside>
        </div>
      )}
    </>
  );
};
