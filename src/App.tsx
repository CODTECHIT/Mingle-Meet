import React, { useEffect, useState } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { AppScreen } from './models/types';
import { MingleRepository } from './repository/mingleRepository';
import { MINGLE_ASSETS } from './theme/theme';
import { AdminPanelShell } from './components/admin/AdminPanelShell';

// Shared Chrome & Overlays
import { AppHeader } from './components/shared/AppHeader';
import { BottomNav } from './components/shared/BottomNav';
import { SideDrawer } from './components/shared/SideDrawer';
import { ReportBlockModal } from './components/shared/ReportBlockModal';
import { CreatorUnavailableModal } from './components/shared/CreatorUnavailableModal';

// Entry & Auth
import { JoinScreen } from './components/auth/JoinScreen';
import { LoginScreen } from './components/auth/LoginScreen';
import { FemaleOnboardingScreen } from './components/auth/FemaleOnboardingScreen';
import { MaleRegistrationScreen } from './components/auth/MaleRegistrationScreen';
import { ForgotPasswordScreen } from './components/auth/ForgotPasswordScreen';

// Male Screens
import { MaleHomeScreen } from './components/male/MaleHomeScreen';
import { MaleDiscoverScreen } from './components/male/MaleDiscoverScreen';
import { CreatorProfileScreen } from './components/male/CreatorProfileScreen';
import { PrivateSpaceScreen } from './components/male/PrivateSpaceScreen';
import { PrivateFeedScreen } from './components/male/PrivateFeedScreen';
import { MaleLiveStreamsScreen } from './components/male/MaleLiveStreamsScreen';
import { MaleChatsScreen } from './components/male/MaleChatsScreen';

// Female Screens
import { FemaleHomeScreen } from './components/female/FemaleHomeScreen';
import { FemaleEarningsScreen } from './components/female/FemaleEarningsScreen';
import { FemaleGoLiveScreen } from './components/female/FemaleGoLiveScreen';
import { FemaleChatsScreen } from './components/female/FemaleChatsScreen';
import { FemaleMyFansScreen } from './components/female/FemaleMyFansScreen';
import { CreatorStudioScreen } from './components/female/CreatorStudioScreen';

// Sub-Pages
import { ChatDetailScreen } from './components/subpages/ChatDetailScreen';
import { CallOverlay } from './components/subpages/CallOverlay';
import { LiveViewerScreen } from './components/subpages/LiveViewerScreen';
import { LiveBroadcasterScreen } from './components/subpages/LiveBroadcasterScreen';
import { TransactionHistoryScreen } from './components/subpages/TransactionHistoryScreen';
import { RandomConnectScreen } from './components/subpages/RandomConnectScreen';
import { GroupRoomsScreen } from './components/subpages/GroupRoomsScreen';
import { RewardsScreen } from './components/subpages/RewardsScreen';
import { CallHistoryScreen } from './components/subpages/CallHistoryScreen';
import {
  SubscriptionCheckoutScreen,
  WalletScreen,
  WithdrawScreen,
} from './components/subpages/CommerceScreens';
import {
  BankDetailsScreen,
  EditProfileScreen,
  HelpSupportScreen,
  LegalDocScreen,
  NotificationsScreen,
  SettingsScreen,
  SocialListsScreen,
  VerificationStatusScreen,
} from './components/subpages/UtilityScreens';

const AUTH_ROUTES: Set<AppScreen> = new Set([
  'join',
  'login',
  'forgot_password',
  'onboarding_female',
  'onboarding_male',
]);

const TAB_ROUTES: Set<AppScreen> = new Set([
  'male_home',
  'male_discover',
  'male_private_space',
  'male_live_streams',
  'male_chats',
  'female_home',
  'female_earnings',
  'female_go_live',
  'female_chats',
  'female_my_fans',
]);

const MingleShell: React.FC = () => {
  const { state, restoringSession, screen, toast, navigate } = useApp();
  const [showSplash, setShowSplash] = useState(() => !state.currentUser);
  useEffect(() => {
    if (!showSplash || restoringSession) return;
    const t = setTimeout(() => setShowSplash(false), 600);
    return () => clearTimeout(t);
  }, [showSplash, restoringSession]);

  const isAdmin = screen === 'admin_panel';
  const toastNode = toast ? (
    <div className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-[80] w-[90%] max-w-[380px]">
      <div
        className={`rounded-2xl px-4 py-2.5 text-xs font-semibold text-center shadow-lg border ${
          isAdmin
            ? toast.tone === 'gold'
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : toast.tone === 'green'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : toast.tone === 'red'
                  ? 'bg-red-50 border-red-300 text-red-900'
                  : 'bg-white border-rose-300 text-slate-900'
            : toast.tone === 'gold'
              ? 'bg-[#2C1906]/95 border-[#FFC928] text-[#FFE36B]'
              : toast.tone === 'green'
                ? 'bg-[#0F331C]/95 border-[#22C55E] text-[#BBF7D0]'
                : toast.tone === 'red'
                  ? 'bg-[#3D0A14]/95 border-[#E5383B] text-[#FECACA]'
                  : 'bg-[#2A0717]/95 border-[#FF3D8B] text-white'
        }`}
      >
        {toast.text}
      </div>
    </div>
  ) : null;

  if (isAdmin) {
    return (
      <>
        <AdminPanelShell />
        {toastNode}
      </>
    );
  }

  const isAuthRoute = AUTH_ROUTES.has(screen);
  const isTabRoute = TAB_ROUTES.has(screen);

  const renderScreen = () => {
    switch (screen) {
      case 'join':
        return <JoinScreen />;
      case 'login':
        return <LoginScreen />;
      case 'forgot_password':
        return <ForgotPasswordScreen />;
      case 'onboarding_female':
        return <FemaleOnboardingScreen />;
      case 'onboarding_male':
        return <MaleRegistrationScreen />;
      case 'male_home':
        return <MaleHomeScreen />;
      case 'male_discover':
        return <MaleDiscoverScreen />;
      case 'male_private_space':
        return <PrivateSpaceScreen />;
      case 'male_live_streams':
        return <MaleLiveStreamsScreen />;
      case 'male_chats':
        return <MaleChatsScreen />;
      case 'female_home':
        return <FemaleHomeScreen />;
      case 'female_earnings':
        return <FemaleEarningsScreen />;
      case 'female_go_live':
        return <FemaleGoLiveScreen />;
      case 'female_chats':
        return <FemaleChatsScreen />;
      case 'female_my_fans':
        return <FemaleMyFansScreen />;
      case 'profile_detail':
        return <CreatorProfileScreen />;
      case 'chat_detail':
        return <ChatDetailScreen />;
      case 'live_viewer':
        return <LiveViewerScreen />;
      case 'live_broadcaster':
        return <LiveBroadcasterScreen />;
      case 'wallet':
        return <WalletScreen />;
      case 'subscription_checkout':
        return <SubscriptionCheckoutScreen />;
      case 'withdraw':
        return <WithdrawScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'edit_profile':
        return <EditProfileScreen />;
      case 'followers':
        return <SocialListsScreen mode="followers" />;
      case 'following':
        return <SocialListsScreen mode="following" />;
      case 'liked_profiles':
        return <SocialListsScreen mode="liked_profiles" />;
      case 'blocked_users':
        return <SocialListsScreen mode="blocked_users" />;
      case 'bookings':
        return <SocialListsScreen mode="bookings" />;
      case 'settings':
        return <SettingsScreen />;
      case 'verification_status':
        return <VerificationStatusScreen />;
      case 'help_support':
        return <HelpSupportScreen />;
      case 'legal_doc':
        return <LegalDocScreen />;
      case 'private_feed':
        return <PrivateFeedScreen />;
      case 'creator_studio':
        return <CreatorStudioScreen />;
      case 'transaction_history':
        return <TransactionHistoryScreen />;
      case 'random_connect':
        return <RandomConnectScreen />;
      case 'group_rooms':
        return <GroupRoomsScreen />;
      case 'rewards':
        return <RewardsScreen />;
      case 'call_history':
        return <CallHistoryScreen />;
      case 'bank_details':
        return <BankDetailsScreen />;
      default:
        return <JoinScreen />;
    }
  };

  return (
    <div
      className="min-h-dvh w-full flex items-center justify-center bg-[#050103] relative"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 15%, rgba(255, 20, 105, 0.16), transparent 55%), radial-gradient(circle at 80% 85%, rgba(255, 201, 40, 0.08), transparent 45%)',
      }}
    >
      {/* Desktop Quick Switch to Full-Width Admin Panel */}
      <button
        type="button"
        onClick={() => navigate('admin_panel')}
        className="hidden md:inline-flex items-center gap-2 fixed top-4 right-5 z-40 px-3.5 py-2 rounded-xl bg-[#16050E]/95 border border-[#FF3D8B]/55 text-xs font-semibold text-white hover:border-[#FFC928] hover:text-[#FFE36B] shadow-lg transition-colors cursor-pointer"
      >
        <LayoutDashboard size={15} className="text-[#FFC928]" />
        Admin Panel
      </button>

      {/* Mobile App Viewport Frame (390-430px optimal proportions, edge-to-edge on mobile) */}
      <div className="relative w-full max-w-[430px] h-dvh md:h-[min(860px,calc(100dvh-24px))] bg-[#0A0206] md:rounded-[30px] md:border md:border-[#FF2D7A]/40 md:shadow-[0_0_64px_rgba(255,20,105,0.22)] flex flex-col overflow-hidden">
        {!isAuthRoute && <AppHeader showBack={!isTabRoute} />}

        <main
          className="flex-1 min-h-0 overflow-y-auto no-scrollbar relative"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 90% 25% at 50% 0%, rgba(255, 20, 105, 0.14) 0%, transparent 70%)',
          }}
        >
          {renderScreen()}
        </main>

        {!isAuthRoute && screen !== 'chat_detail' && <BottomNav />}

        {/* Floating Toast Notification */}
        {toastNode}

        {/* Animated Splash Screen */}
        {(showSplash || restoringSession) && (
          <button
            type="button"
            onClick={() => setShowSplash(false)}
            aria-label="Skip splash screen"
            className="absolute inset-0 z-50 bg-[#0A0206] flex flex-col items-center justify-center gap-4 text-center cursor-pointer"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 35%, rgba(255, 20, 105, 0.35), transparent 60%), radial-gradient(circle at 50% 75%, rgba(255, 201, 40, 0.16), transparent 55%)',
            }}
          >
            <img
              src={MINGLE_ASSETS.icon}
              alt="Mingle"
              className="w-24 h-24 rounded-3xl object-contain animate-pulse drop-shadow-[0_0_24px_rgba(255,20,105,0.6)]"
            />
            <img
              src={MINGLE_ASSETS.wordmark}
              alt="Mingle Meet"
              className="h-12 w-auto object-contain"
            />
            <p className="text-[11px] font-semibold tracking-widest uppercase text-[#FFC928]">
              Meet • Talk • Connect
            </p>
          </button>
        )}
      </div>

      {/* Global Overlays */}
      <SideDrawer />
      <CallOverlay />
      <ReportBlockModal />
      <CreatorUnavailableModal />
    </div>
  );
};

class MingleErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage?: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error?.message || String(error) };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-[#0A0206] flex items-center justify-center p-6 text-center">
          <div className="w-full max-w-[360px] mingle-panel-pink rounded-3xl p-6 space-y-4">
            <h1 className="text-xl font-bold gold-text-gradient">Something went wrong</h1>
            <p className="text-xs text-[#D9C9D0] leading-relaxed">
              Mingle ran into an unexpected error. You can safely reset your local session and reload the app.
            </p>
            {this.state.errorMessage && (
              <p className="text-[10px] text-[#FF8A8E] bg-[#1A050E] rounded-xl p-2 break-words">
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                MingleRepository.resetState();
                window.location.reload();
              }}
              className="w-full py-3 rounded-full mingle-btn-pink text-sm font-bold text-white cursor-pointer"
            >
              Reset &amp; Reload Mingle
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <MingleErrorBoundary>
      <AppProvider>
        <MingleShell />
      </AppProvider>
    </MingleErrorBoundary>
  );
}
