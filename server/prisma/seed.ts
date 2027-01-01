import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment variables before seeding.');
  }

  const existingAdmin = await prisma.staffAdmin.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.staffAdmin.create({
      data: {
        name: 'Super Admin',
        email: adminEmail,
        passwordHash,
        role: 'Platform Owner',
        isSuperAdmin: true,
        permissions: ['all'],
        allowedSections: ['all'],
        status: 'active',
        active: true,
      },
    });
  }

  const plans = [
    {
      id: 'basic',
      name: 'Basic',
      priceInr: 499,
      durationDays: 7,
      durationLabel: '7 Days',
      popular: false,
      icon: 'diamond',
      features: ['View Limited Profiles', 'Basic Search Filters', 'Chat & Call Access'],
      ctaLabel: 'Subscribe',
    },
    {
      id: 'premium',
      name: 'Premium',
      priceInr: 1499,
      durationDays: 30,
      durationLabel: '30 Days',
      popular: true,
      icon: 'crown',
      features: ['View All Private Profiles', 'Near Me (Radius) Access', 'Book & Meet Request', 'Priority Support'],
      ctaLabel: 'Subscribe Now',
    },
    {
      id: 'diamond',
      name: 'Diamond',
      priceInr: 2999,
      durationDays: 90,
      durationLabel: '90 Days',
      popular: false,
      icon: 'diamond',
      features: ['All Premium Benefits', 'Verified VIP Profiles', 'Higher Match Priority', 'Exclusive Meet Options'],
      ctaLabel: 'Subscribe',
    },
  ];

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { id: plan.id },
      update: {},
      create: plan,
    });
  }

  const coinPacks = [
    { id: 'cp_250', coins: 250, bonusCoins: 25, priceInr: 199, popular: false },
    { id: 'cp_750', coins: 750, bonusCoins: 100, priceInr: 499, popular: false },
    { id: 'cp_1500', coins: 1500, bonusCoins: 250, priceInr: 999, popular: true },
    { id: 'cp_3500', coins: 3500, bonusCoins: 700, priceInr: 2199, popular: false },
  ];

  for (const pack of coinPacks) {
    await prisma.coinPack.upsert({
      where: { id: pack.id },
      update: {},
      create: pack,
    });
  }

  const gifts = [
    { id: 'g_rose', name: 'Rose', emoji: '🌹', coins: 10, inrValue: 8, accentColor: '#FF1469' },
    { id: 'g_latte', name: 'Latte', emoji: '☕', coins: 25, inrValue: 20, accentColor: '#FFC928' },
    { id: 'g_starlight', name: 'Starlight', emoji: '✨', coins: 50, inrValue: 40, accentColor: '#B45CFF' },
    { id: 'g_bouquet', name: 'Bouquet', emoji: '💐', coins: 150, inrValue: 120, accentColor: '#FF4D97' },
    { id: 'g_crown', name: 'Super Fan', emoji: '🏆', coins: 500, inrValue: 400, accentColor: '#FFC928' },
  ];

  for (const gift of gifts) {
    await prisma.gift.upsert({
      where: { id: gift.id },
      update: {},
      create: gift,
    });
  }

  const defaultSettings: Array<{ key: string; value: object }> = [
    {
      key: 'commissionRates',
      value: {
        video_call: 25,
        voice_call: 25,
        paid_chat: 25,
        live_stream: 30,
        fan_gifts: 20,
      },
    },
    {
      key: 'servicePricing',
      value: {
        privateChatCoinsPerMin: 10,
        privateChatFemaleInrPerMin: 5,
        audioCallCoinsPerMin: 40,
        audioCallFemaleInrPerMin: 18,
        videoCallCoinsPerMin: 80,
        videoCallFemaleInrPerMin: 36,
        randomChatCoinsPerMin: 15,
        randomChatFemaleInrPerMin: 6,
        randomAudioCoinsPerMin: 45,
        randomAudioFemaleInrPerMin: 20,
        randomVideoCoinsPerMin: 90,
        randomVideoFemaleInrPerMin: 40,
        liveStreamCoinsPerMin: 20,
        liveStreamFemaleInrPerMin: 8,
        groupRoomCoinsPerMin: 25,
        groupRoomFemaleInrPerMin: 10,
        minWithdrawalInr: 500,
        referralBonusCoins: 50,
        welcomeBonusCoins: 50,
      },
    },
    {
      key: 'freeCoinsConfig',
      value: {
        signupBonusCoins: 0,
        dailyCheckInCoins: 15,
        freeTalkMinutes: 5,
        promoEnabled: true,
      },
    },
    {
      key: 'randomConnectConfig',
      value: { enabled: true, allowText: true, allowAudio: true, allowVideo: true },
    },
    {
      key: 'legalDocs',
      value: {
        about: {
          title: 'About Mingle',
          points: [
            'Mingle (Meet • Talk • Connect) is an 18+ social community for live streaming, private chat, voice calls, video calls, and creator gifting.',
            'All members and creators complete 18+ age & identity verification prior to calling, streaming, or withdrawing earnings.',
          ],
        },
        terms: {
          title: 'Terms & Conditions',
          points: [
            'Users must be 18 years or older with valid identity verification.',
            'Access to creator calls, chats, and live streams is governed by active subscription plans and platform rules.',
          ],
        },
        privacy: {
          title: 'Privacy Policy',
          points: [
            'Exact GPS coordinates are never exposed to other users. Approximate distance is displayed only when enabled.',
            'Identity verification documents are encrypted and used solely for 18+ age and safety verification.',
          ],
        },
        guidelines: {
          title: '18+ Community Guidelines',
          points: [
            'Zero tolerance for harassment, underage accounts, or non-consensual behavior.',
            'Female creators have instant Report and Block controls across chats, calls, and meet-up requests.',
          ],
        },
      },
    },
  ];

  for (const s of defaultSettings) {
    await prisma.platformSetting.upsert({
      where: { key: s.key },
      update: {},
      create: { key: s.key, value: s.value },
    });
  }

  console.log('Seeded platform configuration and super admin successfully.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
