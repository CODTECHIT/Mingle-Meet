import React, { useMemo, useState } from 'react';
import { Crown, Heart, Lock, MessageCircle, Sparkles, Unlock, Video, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FemaleProfile, Media, PlanTier } from '../../models/types';
import { apiRequest } from '../../services/apiClient';
import { FilterChip, GlowButton, SafeImage, VerifiedTick } from '../shared/CommonUI';

interface FeedPost {
  media: Media;
  creator: FemaleProfile;
}

const TIER_RANK: Record<PlanTier, number> = {
  free: 0,
  basic: 1,
  premium: 2,
  diamond: 3,
};

export const PrivateFeedScreen: React.FC = () => {
  const {
    state,
    visibleCreators,
    activeSubscriptionPlan,
    openCreatorProfile,
    openChatWithCreator,
    openSubscriptionCheckout,
    startCall,
  } = useApp();

  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked' | 'following'>('all');
  const [likedOverrides, setLikedOverrides] = useState<Record<string, boolean>>({});
  const [previewPost, setPreviewPost] = useState<FeedPost | null>(null);

  const likedIds = useMemo(
    () =>
      posts
        .filter(({ media }) =>
          likedOverrides[media.id] !== undefined ? likedOverrides[media.id] : Boolean(media.likedByMe)
        )
        .map(({ media }) => media.id),
    [posts, likedOverrides]
  );

  const userRank = TIER_RANK[activeSubscriptionPlan] ?? 0;

  const posts = useMemo<FeedPost[]>(() => {
    const list: FeedPost[] = [];
    visibleCreators.forEach((creator) => {
      creator.photos.forEach((media) => {
        list.push({ media, creator });
      });
    });
    return list.sort((a, b) => b.media.createdAt.localeCompare(a.media.createdAt));
  }, [visibleCreators]);

  const isPostLocked = (media: Media) => {
    if (!media.locked) return false;
    const req = media.requiredTier ? (TIER_RANK[media.requiredTier] ?? 2) : 1;
    return userRank < req;
  };

  const filtered = useMemo(() => {
    return posts.filter(({ media, creator }) => {
      const locked = isPostLocked(media);
      if (filter === 'unlocked') return !locked;
      if (filter === 'locked') return locked;
      if (filter === 'following') return state.followedCreatorIds.includes(creator.id);
      return true;
    });
  }, [posts, filter, userRank, state.followedCreatorIds]);

  const togglePostLike = (id: string) => {
    const currentlyLiked = likedIds.includes(id);
    setLikedOverrides((prev) => ({ ...prev, [id]: !currentlyLiked }));
    void apiRequest(`/media/${id}/like`, { method: 'POST' }).catch(() => {});
  };

  return (
    <div className="px-2.5 pt-2 pb-5 space-y-3">
      {/* Header */}
      <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-2xl p-3.5 flex items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-bold text-white flex items-center gap-1.5">
            <Sparkles size={16} className="text-[#FFC928]" />
            Member Posts
          </h1>
          <p className="text-[11px] text-[#E6D6DD]">
            Exclusive photos &amp; moments from verified creators
          </p>
        </div>
        {activeSubscriptionPlan === 'free' ? (
          <button
            type="button"
            onClick={() => openSubscriptionCheckout('premium')}
            className="rounded-full mingle-btn-gold px-3 py-1.5 text-[11px] font-bold text-[#1A050E] shrink-0 cursor-pointer"
          >
            Unlock All
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#241207] border border-[#FFC928] px-2.5 py-1 text-[10px] font-bold text-[#FFE36B] capitalize shrink-0">
            <Crown size={11} fill="#FFC928" /> {activeSubscriptionPlan}
          </span>
        )}
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <FilterChip active={filter === 'all'} label={`All (${posts.length})`} onClick={() => setFilter('all')} />
        <FilterChip
          active={filter === 'unlocked'}
          label="Unlocked"
          icon={<Unlock size={11} className="text-[#4ADE80]" />}
          onClick={() => setFilter('unlocked')}
        />
        <FilterChip
          active={filter === 'locked'}
          label="VIP Locked"
          icon={<Lock size={11} className="text-[#FFC928]" />}
          onClick={() => setFilter('locked')}
        />
        <FilterChip
          active={filter === 'following'}
          label="Following"
          icon={<Heart size={11} className="text-[#FF3D8B]" />}
          onClick={() => setFilter('following')}
        />
      </div>

      {/* 2-Column Larger Photo Cards */}
      {filtered.length === 0 ? (
        <div className="mingle-panel-pink rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-white">No posts match this filter</p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-2 text-xs text-[#FF4D97] underline cursor-pointer"
          >
            Show All Posts
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map(({ media, creator }) => {
            const locked = isPostLocked(media);
            const liked = likedIds.includes(media.id);
            return (
              <div
                key={media.id}
                onClick={() => {
                  if (locked) {
                    openSubscriptionCheckout(media.requiredTier ?? 'premium');
                  } else {
                    setPreviewPost({ media, creator });
                  }
                }}
                className="relative rounded-[18px] overflow-hidden mingle-card-gold bg-[#1A050E] h-[235px] cursor-pointer group"
              >
                <SafeImage
                  src={media.url}
                  alt={media.caption || creator.name}
                  className={`w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03] ${
                    locked ? 'blur-[7px] scale-110' : ''
                  }`}
                />

                {/* Top Badges */}
                <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                      locked
                        ? 'bg-[#FF1469] text-white'
                        : media.locked
                          ? 'bg-[#241207]/90 border border-[#FFC928] text-[#FFE36B]'
                          : 'bg-black/60 text-white'
                    }`}
                  >
                    {locked ? media.requiredTier ?? 'VIP' : media.locked ? 'VIP Unlocked' : 'Public'}
                  </span>
                  <button
                    type="button"
                    aria-label="Like post"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePostLike(media.id);
                    }}
                    className="w-7 h-7 rounded-full bg-black/50 flex items-center justify-center cursor-pointer"
                  >
                    <Heart
                      size={13}
                      className={liked ? 'text-[#FF1469]' : 'text-white'}
                      fill={liked ? '#FF1469' : 'none'}
                    />
                  </button>
                </div>

                {/* Locked Overlay */}
                {locked && (
                  <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center p-3 text-center">
                    <div className="w-10 h-10 rounded-full bg-[#241207]/90 border border-[#FFC928] flex items-center justify-center mb-1.5">
                      <Lock size={18} className="text-[#FFC928]" />
                    </div>
                    <p className="text-xs font-bold text-white">Subscribe to Unlock</p>
                    <p className="text-[10px] text-[#FFE36B] capitalize mt-0.5">
                      {media.requiredTier ?? 'Premium'} Plan
                    </p>
                  </div>
                )}

                {/* Bottom Creator Info */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0206] via-[#0A0206]/85 to-transparent pt-8 pb-2.5 px-2.5">
                  <div className="flex items-center gap-1.5">
                    <SafeImage
                      src={creator.avatar}
                      alt={creator.name}
                      className="w-5 h-5 rounded-full object-cover object-top border border-[#FFC928]/80 shrink-0"
                    />
                    <span className="text-xs font-bold text-white truncate">{creator.name}</span>
                    {creator.verified && <VerifiedTick size="xs" />}
                  </div>
                  {media.caption && (
                    <p className="text-[10px] text-[#E6D6DD] truncate mt-1">{media.caption}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Post Preview Modal */}
      {previewPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B0410]/65 backdrop-blur-md p-4">
          <div className="w-full max-w-[390px] mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl overflow-hidden">
            <div className="relative h-[340px]">
              <SafeImage
                src={previewPost.media.url}
                alt={previewPost.media.caption || previewPost.creator.name}
                className="w-full h-full object-cover object-top"
              />
              <button
                type="button"
                onClick={() => setPreviewPost(null)}
                aria-label="Close preview"
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    const id = previewPost.creator.id;
                    setPreviewPost(null);
                    openCreatorProfile(id);
                  }}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <SafeImage
                    src={previewPost.creator.avatar}
                    alt={previewPost.creator.name}
                    className="w-9 h-9 rounded-full object-cover object-top border border-[#FFC928]"
                  />
                  <div className="text-left">
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-bold text-white">{previewPost.creator.name}</span>
                      {previewPost.creator.verified && <VerifiedTick size="xs" />}
                    </div>
                    <p className="text-[10.5px] text-[#D9C9D0]">{previewPost.creator.city}</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => togglePostLike(previewPost.media.id)}
                  className="w-9 h-9 rounded-full bg-[#240614] border border-[#FF3D8B]/60 flex items-center justify-center cursor-pointer"
                >
                  <Heart
                    size={16}
                    className={likedIds.includes(previewPost.media.id) ? 'text-[#FF1469]' : 'text-white'}
                    fill={likedIds.includes(previewPost.media.id) ? '#FF1469' : 'none'}
                  />
                </button>
              </div>
              {previewPost.media.caption && (
                <p className="text-xs text-[#F1DDE6]">{previewPost.media.caption}</p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <GlowButton
                  variant="outline-pink"
                  size="sm"
                  onClick={() => {
                    const c = previewPost.creator;
                    setPreviewPost(null);
                    openChatWithCreator(c);
                  }}
                >
                  <MessageCircle size={14} /> Message
                </GlowButton>
                <GlowButton
                  variant="gold"
                  size="sm"
                  onClick={() => {
                    const c = previewPost.creator;
                    setPreviewPost(null);
                    startCall(c.id, c.name, c.avatar, 'video', c.videoCallCoinsPerMin);
                  }}
                >
                  <Video size={14} /> Video Call
                </GlowButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
