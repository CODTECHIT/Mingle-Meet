import { EarningCategory, Transaction } from '../models/types';
import { CATEGORY_COLORS, CATEGORY_LABELS } from '../theme/theme';

export type EarningsPeriod = 'today' | 'week' | 'month' | 'all';

export interface CategoryBreakdownItem {
  category: EarningCategory;
  label: string;
  amountInr: number;
  percentage: number;
  color: string;
  subtitle: string;
  count: number;
}

export interface EarningsSummary {
  todayInr: number;
  weekInr: number;
  monthInr: number;
  allTimeInr: number;
  selectedTotalInr: number;
  breakdown: CategoryBreakdownItem[];
}

const REFERENCE_DATE = new Date('2026-12-22T23:59:59.000Z');
const EARNING_CATEGORIES: EarningCategory[] = [
  'video_call',
  'voice_call',
  'paid_chat',
  'live_stream',
  'fan_gifts',
];

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

function isInPeriod(isoDate: string, period: EarningsPeriod): boolean {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return false;
  if (period === 'all') return true;
  if (period === 'today') {
    return (
      date.getUTCFullYear() === REFERENCE_DATE.getUTCFullYear() &&
      date.getUTCMonth() === REFERENCE_DATE.getUTCMonth() &&
      date.getUTCDate() === REFERENCE_DATE.getUTCDate()
    );
  }
  if (period === 'week') {
    const diffMs = REFERENCE_DATE.getTime() - date.getTime();
    return diffMs >= 0 && diffMs <= 7 * 24 * 60 * 60 * 1000;
  }
  if (period === 'month') {
    return (
      date.getUTCFullYear() === REFERENCE_DATE.getUTCFullYear() &&
      date.getUTCMonth() === REFERENCE_DATE.getUTCMonth()
    );
  }
  return true;
}

/**
 * Computes all period totals, category sums, and exact percentages strictly
 * from the transaction ledger so every chart and stat tile is mathematically consistent.
 */
export function computeEarningsSummary(
  transactions: Transaction[],
  selectedPeriod: EarningsPeriod
): EarningsSummary {
  const earningTxs = transactions.filter(
    (tx) =>
      tx.direction === 'credit' &&
      EARNING_CATEGORIES.includes(tx.category as EarningCategory)
  );

  const sumForPeriod = (p: EarningsPeriod) =>
    earningTxs
      .filter((tx) => isInPeriod(tx.createdAt, p))
      .reduce((acc, tx) => acc + tx.amountInr, 0);

  const todayInr = sumForPeriod('today');
  const weekInr = sumForPeriod('week');
  const monthInr = sumForPeriod('month');
  const allTimeInr = sumForPeriod('all');

  const scopedTxs = earningTxs.filter((tx) => isInPeriod(tx.createdAt, selectedPeriod));
  const selectedTotalInr = scopedTxs.reduce((acc, tx) => acc + tx.amountInr, 0);

  const rawBreakdown = EARNING_CATEGORIES.map((category) => {
    const catTxs = scopedTxs.filter((tx) => tx.category === category);
    const amountInr = catTxs.reduce((acc, tx) => acc + tx.amountInr, 0);
    const totalMins = catTxs.reduce((acc, tx) => acc + (tx.durationMins ?? 0), 0);
    const totalMsgs = catTxs.reduce((acc, tx) => acc + (tx.messagesCount ?? 0), 0);
    const totalViewers = catTxs.reduce((acc, tx) => acc + (tx.viewersCount ?? 0), 0);
    const totalGifts = catTxs.reduce((acc, tx) => acc + (tx.giftsCount ?? 0), 0);

    let subtitle = `${catTxs.length} entries`;
    if (category === 'video_call') {
      subtitle = `${catTxs.length} sessions • ${totalMins} mins`;
    } else if (category === 'voice_call') {
      subtitle = `${catTxs.length} calls • ${totalMins} mins`;
    } else if (category === 'paid_chat') {
      subtitle = `${totalMsgs} messages`;
    } else if (category === 'live_stream') {
      subtitle = `${catTxs.length} streams • ${formatInr(totalViewers)} viewers`;
    } else if (category === 'fan_gifts') {
      subtitle = `${totalGifts || catTxs.length} fan gifts & tips`;
    }

    const rawPct = selectedTotalInr > 0 ? (amountInr / selectedTotalInr) * 100 : 0;
    return {
      category,
      label: CATEGORY_LABELS[category],
      amountInr,
      percentage: Number(rawPct.toFixed(1)),
      color: CATEGORY_COLORS[category],
      subtitle,
      count: catTxs.length,
    };
  });

  // Normalize rounding residue onto the largest non-zero slice so percentages total exactly 100.0%
  if (selectedTotalInr > 0) {
    const sumPct = rawBreakdown.reduce((acc, item) => acc + item.percentage, 0);
    const diff = Number((100 - sumPct).toFixed(1));
    if (Math.abs(diff) > 0 && Math.abs(diff) <= 0.5) {
      let maxIdx = 0;
      for (let i = 1; i < rawBreakdown.length; i++) {
        if (rawBreakdown[i].amountInr > rawBreakdown[maxIdx].amountInr) {
          maxIdx = i;
        }
      }
      rawBreakdown[maxIdx].percentage = Number(
        (rawBreakdown[maxIdx].percentage + diff).toFixed(1)
      );
    }
  }

  return {
    todayInr,
    weekInr,
    monthInr,
    allTimeInr,
    selectedTotalInr,
    breakdown: rawBreakdown,
  };
}
