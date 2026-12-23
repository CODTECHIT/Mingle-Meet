export type AdminSectionId =
  | 'dashboard'
  | 'users'
  | 'creators'
  | 'verifications'
  | 'live_streams'
  | 'bookings'
  | 'transactions'
  | 'payouts'
  | 'plans'
  | 'gifts'
  | 'reports'
  | 'blocks';

export interface AdminNavGroup {
  id: string;
  label: string;
  items: {
    id: AdminSectionId;
    label: string;
    description: string;
  }[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        description: 'Live platform KPIs, earnings breakdown, and moderation queues',
      },
    ],
  },
  {
    id: 'people',
    label: 'People & Verification',
    items: [
      {
        id: 'users',
        label: 'Users & Members',
        description: 'Manage registered member and creator accounts',
      },
      {
        id: 'creators',
        label: 'Creator Profiles',
        description: 'Manage creator discovery profiles, rates, and presence',
      },
      {
        id: 'verifications',
        label: '18+ KYC Verification',
        description: 'Review age checks, selfie proofs, and ID documents',
      },
    ],
  },
  {
    id: 'live_sessions',
    label: 'Live & Sessions',
    items: [
      {
        id: 'live_streams',
        label: 'Live Streams',
        description: 'Monitor active rooms, schedule broadcasts, and manage replays',
      },
      {
        id: 'bookings',
        label: 'Online Bookings',
        description: 'Manage 1-on-1 online video, voice, and private room bookings',
      },
    ],
  },
  {
    id: 'finance',
    label: 'Finance & Catalog',
    items: [
      {
        id: 'transactions',
        label: 'Transactions Ledger',
        description: 'Audit coin recharges, calls, chats, and gift credits',
      },
      {
        id: 'payouts',
        label: 'Payout Requests',
        description: 'Approve and track creator UPI and bank withdrawals',
      },
      {
        id: 'plans',
        label: 'Subscription Plans',
        description: 'Configure Private Space tiers, pricing, and perks',
      },
      {
        id: 'gifts',
        label: 'Virtual Gifts',
        description: 'Configure gift catalog, coin prices, and creator payout values',
      },
    ],
  },
  {
    id: 'safety',
    label: 'Trust & Safety',
    items: [
      {
        id: 'reports',
        label: 'Safety Reports',
        description: 'Investigate and resolve user reports across chats, calls, and live rooms',
      },
      {
        id: 'blocks',
        label: 'Blocked Users',
        description: 'Manage platform blocklists and review access restrictions',
      },
    ],
  },
];

export function getAdminSectionMeta(section: AdminSectionId): {
  groupLabel: string;
  label: string;
  description: string;
} {
  for (const g of ADMIN_NAV_GROUPS) {
    const found = g.items.find((i) => i.id === section);
    if (found) {
      return { groupLabel: g.label, label: found.label, description: found.description };
    }
  }
  return {
    groupLabel: 'Overview',
    label: 'Dashboard',
    description: 'Platform overview',
  };
}
