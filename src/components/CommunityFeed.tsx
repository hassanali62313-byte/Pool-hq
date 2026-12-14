import React, { useState } from 'react';
import { Heart, MessageCircle, Share2, Video, Image, Trash2, ShieldCheck, CheckCircle2, Send, Flame, Sparkles } from 'lucide-react';

interface Post {
  id: string;
  author: string;
  avatar: string;
  verifiedTier: 0 | 1 | 2;
  content: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  likes: number;
  comments: { id: string; author: string; text: string }[];
  isAnnouncement?: boolean;
  isSponsored?: boolean;
}

export const CommunityFeed: React.FC = () => {
  const [isAdmin] = useState<boolean>(true); // Admin has exclusive authority to delete any post/account
  const [posts, setPosts] = useState<Post[]>([
    {
      id: '1',
      author: 'Admin Announcement',
      avatar: '👑',
      verifiedTier: 2,
      content: 'Welcome to the Ultimate Billiards Social Lounge! Check out our new Ultra Exclusive high-roller room and weekly grand championship tournaments with 100,000 Cr prize pools.',
      isAnnouncement: true,
      likes: 342,
      comments: [
        { id: 'c1', author: 'Alex Vance', text: 'Amazing update! Ready for the tournament.' }
      ]
    },
    {
      id: '2',
      author: 'CueMaster Pro (Sponsored)',
      avatar: '🎱',
      verifiedTier: 2,
      content: 'Upgrade your game today with our Legendary Carbon-Fiber Cue stick in the Instant Shop! 20% off for Tier 2 Verified Players.',
      mediaUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop&q=60',
      mediaType: 'image',
      isSponsored: true,
      likes: 189,
      comments: []
    },
    {
      id: '3',
      author: 'Elena Sterling',
      avatar: '⭐',
      verifiedTier: 1,
      content: 'Hit an incredible 3-rail bank shot in the Mid-Tier Pro Lounge! Check out this highlight clip.',
      mediaType: 'video',
      mediaUrl: 'https://assets.mixkit.co/videos/preview/mixkit-playing-pool-game-in-a-bar-41682-large.mp4',
      likes: 512,
      comments: [
        { id: 'c2', author: 'Hassan Ali', text: 'Pure mastery!' }
      ]
    }
  ]);

  const [newPostText, setNewPostText] = useState('');
  const [newCommentText, setNewCommentText] = useState<{ [postId: string]: string }>({});

  const handleCreatePost = (mediaType?: 'image' | 'video', mediaUrl?: string) => {
    if (!newPostText.trim() && !mediaUrl) return;
    const post: Post = {
      id: Date.now().toString(),
      author: 'You (VIP Shark)',
      avatar: '🦈',
      verifiedTier: 2,
      content: newPostText,
      mediaType,
      mediaUrl,
      likes: 0,
      comments: []
    };
    setPosts([post, ...posts]);
    setNewPostText('');
  };

  const handleDeletePost = (id: string) => {
    if (!isAdmin) {
      alert('Only admin has exclusive authority to remove posts.');
      return;
    }
    if (confirm('Admin action: Are you sure you want to remove this post?')) {
      setPosts(posts.filter(p => p.id !== id));
    }
  };

  const handleLike = (id: string) => {
    setPosts(posts.map(p => p.id === id ? { ...p, likes: p.likes + 1 } : p));
  };

  const handleAddComment = (postId: string) => {
    const text = newCommentText[postId];
    if (!text || !text.trim()) return;
    setPosts(posts.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          comments: [...p.comments, { id: Date.now().toString(), author: 'You', text }]
        };
      }
      return p;
    }));
    setNewCommentText({ ...newCommentText, [postId]: '' });
  };

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-6 select-none pb-20">
      {/* Create Post Card */}
      <div className="p-6 rounded-3xl border border-neutral-200 bg-white shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#9E1B24]/10 flex items-center justify-center text-[#9E1B24] font-bold">
            🦈
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-[#1F1A17] flex items-center gap-1.5">
              <span>Share with Billiards Community</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-800 text-[10px] font-mono">Tier 2 Verified</span>
            </h3>
            <p className="text-[11px] text-neutral-500">Post highlights, announcements, or short clips (&lt;53s)</p>
          </div>
        </div>

        <textarea
          value={newPostText}
          onChange={(e) => setNewPostText(e.target.value)}
          placeholder="What's your winning strategy today? Mention friends with @..."
          rows={3}
          className="w-full p-4 rounded-2xl border border-neutral-200 bg-[#FAF6F0] text-[#1F1A17] text-sm focus:outline-none focus:border-[#9E1B24] resize-none"
        />

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-3 text-xs text-neutral-500">
            <button
              onClick={() => handleCreatePost('image', 'https://images.unsplash.com/photo-1543791187-a828695015b5?w=800&auto=format&fit=crop&q=60')}
              className="flex items-center gap-1.5 hover:text-[#9E1B24] transition-colors"
            >
              <Image className="w-4 h-4" />
              <span>Add Photo</span>
            </button>
            <button
              onClick={() => handleCreatePost('video', 'https://assets.mixkit.co/videos/preview/mixkit-playing-pool-game-in-a-bar-41682-large.mp4')}
              className="flex items-center gap-1.5 hover:text-[#9E1B24] transition-colors"
            >
              <Video className="w-4 h-4" />
              <span>Add Video (&lt;53s)</span>
            </button>
          </div>

          <button
            onClick={() => handleCreatePost()}
            className="px-6 py-2.5 bg-[#9E1B24] text-white text-xs font-semibold rounded-xl hover:bg-[#831818] transition-all shadow-md flex items-center gap-2"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Publish Post</span>
          </button>
        </div>
      </div>

      {/* Feed Stream */}
      <div className="space-y-6">
        {posts.map((post) => (
          <div key={post.id} className={`p-6 rounded-3xl border bg-white shadow-lg space-y-4 ${post.isAnnouncement ? 'border-amber-500/40 bg-amber-500/5' : post.isSponsored ? 'border-blue-500/40 bg-blue-500/5' : 'border-neutral-200'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FAF6F0] border border-neutral-200 flex items-center justify-center text-lg">
                  {post.avatar}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-serif font-bold text-[#1F1A17]">{post.author}</span>
                    {post.verifiedTier === 1 && <span title="Verified Tier 1"><CheckCircle2 className="w-4 h-4 text-blue-600 fill-blue-600/10" /></span>}
                    {post.verifiedTier === 2 && <span title="Verified Tier 2 (Elite Perks)"><ShieldCheck className="w-4 h-4 text-amber-600 fill-amber-600/10" /></span>}
                    {post.isAnnouncement && <span className="px-2 py-0.5 rounded-full bg-amber-500 text-neutral-950 text-[10px] font-mono font-bold">Announcement</span>}
                    {post.isSponsored && <span className="px-2 py-0.5 rounded-full bg-blue-500 text-white text-[10px] font-mono font-bold">Sponsored</span>}
                  </div>
                  <span className="text-[10px] text-neutral-400">Just now</span>
                </div>
              </div>

              {isAdmin && (
                <button
                  onClick={() => handleDeletePost(post.id)}
                  className="p-2 rounded-xl text-red-500 hover:bg-red-50 transition-colors"
                  title="Admin Authority: Remove Post"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <p className="text-xs md:text-sm text-neutral-800 leading-relaxed">{post.content}</p>

            {post.mediaType === 'image' && post.mediaUrl && (
              <div className="rounded-2xl overflow-hidden border border-neutral-200 max-h-96 bg-neutral-950 flex items-center justify-center">
                <img src={post.mediaUrl} alt="Post media" className="w-full h-full object-cover" />
              </div>
            )}

            {post.mediaType === 'video' && post.mediaUrl && (
              <div className="rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-950 aspect-video flex items-center justify-center relative">
                <video src={post.mediaUrl} controls autoPlay muted loop className="w-full h-full object-cover" />
                <span className="absolute bottom-3 left-3 px-2 py-1 rounded bg-black/70 text-white text-[10px] font-mono">Short Clip (&lt;53s)</span>
              </div>
            )}

            {/* Interaction bar */}
            <div className="pt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-600">
              <button
                onClick={() => handleLike(post.id)}
                className="flex items-center gap-1.5 hover:text-[#9E1B24] transition-colors"
              >
                <Heart className="w-4 h-4 text-red-500 fill-red-500/20" />
                <span>{post.likes} Likes</span>
              </button>
              <div className="flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-neutral-400" />
                <span>{post.comments.length} Comments</span>
              </div>
            </div>

            {/* Comments list */}
            {post.comments.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-neutral-50">
                {post.comments.map((c) => (
                  <div key={c.id} className="p-3 rounded-xl bg-[#FAF6F0] border border-neutral-200 text-xs">
                    <strong className="text-[#1F1A17] font-serif">{c.author}:</strong> <span className="text-neutral-700">{c.text}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Add comment input */}
            <div className="flex items-center gap-2 pt-2">
              <input
                type="text"
                value={newCommentText[post.id] || ''}
                onChange={(e) => setNewCommentText({ ...newCommentText, [post.id]: e.target.value })}
                placeholder="Write a comment or mention @friend..."
                className="flex-1 px-3 py-2 rounded-xl border border-neutral-200 bg-[#FAF6F0] text-xs focus:outline-none focus:border-[#9E1B24]"
              />
              <button
                onClick={() => handleAddComment(post.id)}
                className="px-4 py-2 bg-[#9E1B24] text-white text-xs rounded-xl font-semibold hover:bg-[#831818]"
              >
                Reply
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
