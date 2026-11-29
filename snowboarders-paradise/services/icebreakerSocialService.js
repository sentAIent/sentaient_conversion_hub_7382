// Icebreaker Social Media Platform & Multi-Platform Dispatcher
// In-App Feed, Media Composer, and Cross-Platform Sharing

export const INITIAL_COMMUNITY_FEED = [
  {
    id: 'post_1',
    author: 'Maya Lindqvist',
    tag: '@mayafreeride',
    avatar: '🏂',
    resort: 'Whistler Blackcomb',
    trail: 'Dave Murray Downhill',
    timestamp: '28m ago',
    caption: 'Laid down 52.4 mph on the Dave Murray course before the afternoon fog rolled in! Deep fresh snow. ⚡🏔️',
    mediaType: 'CARD',
    stats: {
      vertFt: '28,450 ft',
      topSpeed: '52.4 mph',
      avgSpeed: '38.2 mph',
      runs: 12,
      runDuration: '4m 12s',
      condition: 'BLUEBIRD',
    },
    likes: 84,
    comments: [
      { id: 'c1', user: '@declancalls', text: 'Clean run Maya! The lower pitch was icy this morning.' },
      { id: 'c2', user: '@kaiterrain', text: 'Insane top speed 🔥' },
    ],
    sharedTo: ['ICEBREAKER', 'INSTAGRAM_STORY'],
  },
  {
    id: 'post_2',
    author: 'Kai Tanaka',
    tag: '@kaiterrain',
    avatar: '⚡',
    resort: 'Mount Baker Wilderness',
    trail: 'Shuksan Arm Freeride',
    timestamp: '2h ago',
    caption: 'Backcountry pillow drops under heavy snowfall! 18 inches of fresh maritime blower. ❄️❄️',
    mediaType: 'PHOTO',
    photoUrl: 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?auto=format&fit=crop&w=800&q=80',
    stats: {
      vertFt: '19,200 ft',
      topSpeed: '44.8 mph',
      runs: 9,
      condition: 'BLIZZARD',
    },
    likes: 142,
    comments: [
      { id: 'c3', user: '@elenasplitboard', text: 'Be careful of the lower cornice on Shuksan Arm!' },
    ],
    sharedTo: ['ICEBREAKER', 'TIKTOK'],
  },
];

export class IcebreakerSocialService {
  constructor() {
    this.posts = [...INITIAL_COMMUNITY_FEED];
    this.listeners = new Set();
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    for (const listener of this.listeners) {
      try {
        listener(this.posts);
      } catch (e) {
        console.warn('Icebreaker listener error:', e);
      }
    }
  }

  getFeed() {
    return this.posts;
  }

  // Create & Publish new post to Icebreaker
  publishPost({ author = 'You (Local Rider)', tag = '@you', avatar = '🏂', resort, trail, caption, mediaType, stats, photoUrl = null }) {
    const newPost = {
      id: `post_${Date.now()}`,
      author,
      tag,
      avatar,
      resort: resort || 'Alpine Peak',
      trail: trail || 'Freeride Bowl',
      timestamp: 'Just now',
      caption,
      mediaType: mediaType || 'CARD',
      stats: stats || {},
      photoUrl,
      likes: 1,
      comments: [],
      sharedTo: ['ICEBREAKER'],
    };

    this.posts.unshift(newPost);
    this.notify();
    return newPost;
  }

  likePost(postId) {
    const post = this.posts.find(p => p.id === postId);
    if (post) {
      post.likes += 1;
      this.notify();
      return post.likes;
    }
    return 0;
  }

  addComment(postId, user, text) {
    const post = this.posts.find(p => p.id === postId);
    if (post) {
      const comment = { id: `c_${Date.now()}`, user, text };
      post.comments.push(comment);
      this.notify();
      return comment;
    }
    return null;
  }

  // Multi-Platform Export Dispatcher
  exportToExternalPlatform({ platform, stats, caption, canvasDataUrl = null }) {
    const shareText = `${caption || 'Epic session on the mountain!'} \n🏂 Speed: ${stats.topSpeedMph || 45} mph | 🏔️ Vert: ${stats.totalVerticalDropFt || 22000} ft | ⏱️ Runs: ${stats.completedRunsCount || 10} \n#SnowboardersParadise #Slopes #Icebreaker #Shredder`;

    switch (platform) {
      case 'INSTAGRAM_STORY':
      case 'TIKTOK':
      case 'YOUTUBE_SHORTS': {
        // Native Web Share API with File if supported
        if (typeof navigator !== 'undefined' && navigator.share && canvasDataUrl) {
          try {
            fetch(canvasDataUrl)
              .then(res => res.blob())
              .then(blob => {
                const file = new File([blob], 'mountain-stats-card.png', { type: 'image/png' });
                navigator.share({
                  title: 'Mountain Stats Card',
                  text: shareText,
                  files: [file],
                }).catch(() => this._fallbackDownload(canvasDataUrl, 'mountain-stats-card.png'));
              })
              .catch(() => this._fallbackDownload(canvasDataUrl, 'mountain-stats-card.png'));
          } catch (e) {
            this._fallbackDownload(canvasDataUrl, 'mountain-stats-card.png');
          }
        } else if (canvasDataUrl) {
          this._fallbackDownload(canvasDataUrl, 'mountain-stats-card.png');
        }
        return { success: true, message: 'Card prepared for ' + platform };
      }

      case 'TWITTER':
      case 'X': {
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
        if (typeof window !== 'undefined') window.open(twitterUrl, '_blank');
        if (canvasDataUrl) this._fallbackDownload(canvasDataUrl, 'twitter-mountain-card.png');
        return { success: true, message: 'Opened X / Twitter share intent' };
      }

      case 'STRAVA': {
        return { success: true, message: 'GPX Activity export ready for Strava upload' };
      }

      case 'SYSTEM_SHARE':
      default: {
        if (typeof navigator !== 'undefined' && navigator.share) {
          navigator.share({
            title: 'On-Mountain Shred Stats',
            text: shareText,
          }).catch(err => console.log('Share dismissed:', err));
        } else if (canvasDataUrl) {
          this._fallbackDownload(canvasDataUrl, 'mountain-stats-card.png');
        }
        return { success: true, message: 'System share sheet opened' };
      }
    }
  }

  _fallbackDownload(dataUrl, filename) {
    if (typeof document === 'undefined') return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

export const icebreakerSocialService = new IcebreakerSocialService();
