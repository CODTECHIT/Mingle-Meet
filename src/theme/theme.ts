/**
 * Central Mingle design system tokens, assets, and typography constants.
 * All colors and official logo paths live here so UI components never hardcode visual constants.
 */

export const MINGLE_COLORS = {
  background: '#0A0206',
  cardSurface: '#1A050E',
  surfaceDeep: '#13030A',
  hotPink: '#FF1469',
  pinkGradientStart: '#FF3D8B',
  pinkGradientEnd: '#C8004F',
  pinkBorder: '#8A1A4C',
  gold: '#FFC928',
  goldGradientStart: '#FFE36B',
  goldGradientEnd: '#F5A300',
  onlineGreen: '#22C55E',
  busyRed: '#E5383B',
  chartPurple: '#B45CFF',
  chartBlue: '#1EA7FF',
  textPrimary: '#FFFFFF',
  textSecondary: '#D9C9D0',
} as const;

export const MINGLE_ASSETS = {
  // Official transparent PNG logos
  wordmark: '/assets/images/mingle-wordmark.png',
  icon: '/assets/images/mingle-icon.png',
  logoFull: '/assets/images/mingle-logo-full.png',
  // Tasteful fully-clothed editorial portraits
  portraits: {
    ananya: '/src/assets/images/portrait_ananya_1798001868947.jpg',
    priya: '/src/assets/images/portrait_priya_1798001868809.jpg',
    sneha: '/src/assets/images/portrait_sneha_1798001870093.jpg',
    divya: '/src/assets/images/portrait_divya_1798001870903.jpg',
    megha: '/src/assets/images/portrait_megha_1798001871541.jpg',
    rahul: '/src/assets/images/portrait_rahul_1798001870021.jpg',
  },
} as const;

export const CATEGORY_COLORS: Record<string, string> = {
  video_call: MINGLE_COLORS.hotPink,
  voice_call: MINGLE_COLORS.gold,
  paid_chat: MINGLE_COLORS.chartPurple,
  live_stream: MINGLE_COLORS.onlineGreen,
  fan_gifts: MINGLE_COLORS.chartBlue,
};

export const CATEGORY_LABELS: Record<string, string> = {
  video_call: 'Video Calls',
  voice_call: 'Voice Calls',
  paid_chat: 'Chats (Paid)',
  live_stream: 'Live Streams',
  fan_gifts: 'My Fans (Tips/Gifts)',
};
