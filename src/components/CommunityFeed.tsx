import React, { useState } from 'react';
import { Heart, MessageCircle, Trash2, ShieldCheck, CheckCircle2, Send, Trophy } from 'lucide-react';

interface Post {
  id: string;
  author: string;
  avatar: string;
  verifiedTier: 0 | 1 | 2;
  content: string;
  likes: number;
  comments: { id: string; author: string; text: string }[];
  isAnnouncement?: boolean;
}

export const CommunityFeed: React.FC = () => {
  const [isAdmin] = useState<boolean>(true);
  const [posts, setPosts] = useState<Post[]>([
    {
      id: '1',
      author: 'Tournament Stewards',
      avatar: '👑',
      verifiedTier: 2,
      content:
        'Welcome to the Cue & Crown Skill Tournament Lounge! Explore our 3-tier Free, Standard Credit (10–30 Cr), and Tournament Pass brackets across 8-Ball Pool, Full Snooker, and Luxury Ludo.',
      isAnnouncement: true,
      likes: 342,
      comments: [{ id: 'c1', author: 'Alex Vance', text: 'Loving the new Modern Pastel Ludo board and Snooker frame rules!' }],
    },
    {
      id: '2',
      author: 'Amina Al-Mansoor',
      avatar: '🎯',
      verifiedTier: 2,
      content:
        'Pulled off a double capture in Turbo Ludo using the Obsidian & Gold dice! Anyone queuing for the 30 Credit Standard Room?',
      likes: 189,
      comments: [],
    },
    {
      id: '3',
      author: 'Hassan Ali',
      avatar: '🏆',
      verifiedTier: 2,
      content:
        'Just compiled a 64-break on the Crucible Emerald Snooker table with the Dragon Inlay cue. Drop your best break below!',
      likes: 274,
      comments: [{ id: 'c2', author: 'Kenji Takahashi', text: 'Clean positional play!' }],
    },
  ]);

  const [newPostText, setNewPostText] = useState('');
  const [newCommentText, setNewCommentText] = useState<{ [postId: string]: string }>({});

  const handleCreatePost = () => {
    if (!newPostText.trim()) return;
    const post: Post = {
      id: Date.now().toString(),
      author: 'Club Competitor',
      avatar: '🏆',
      verifiedTier: 1,
      content: newPostText.trim(),
      likes: 0,
      comments: [],
    };
    setPosts([post, ...posts]);
    setNewPostText('');
  };

  const handleDeletePost = (id: string) => {
    if (!isAdmin) return;
    setPosts(posts.filter((p) => p.id !== id));
  };

  const handleLike = (id: string) => {
    setPosts(posts.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p)));
  };

  const handleAddComment = (postId: string) => {
    const text = newCommentText[postId];
    if (!text || !text.trim()) return;
    setPosts(
      posts.map((p) => {
        if (p.id === postId) {
          return {
            ...p,
            comments: [...p.comments, { id: Date.now().toString(), author: 'You', text: text.trim() }],
          };
        }
        return p;
      })
    );
    setNewCommentText({ ...newCommentText, [postId]: '' });
  };

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-6 select-none pb-20 text-[#1F1A17] dark:text-[#F5EFE6]">
      <div className="p-6 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#191412] shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#9E1B24]/10 dark:bg-[#9E1B24]/25 flex items-center justify-center text-[#9E1B24]">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold flex items-center gap-1.5">
              <span>Club Highlights &amp; Tournament Feed</span>
            </h3>
            <p className="text-[11px] text-neutral-500 dark:text-[#B8A89A]">
              Share Pool breaks, Snooker centuries, and Ludo victories with the club.
            </p>
          </div>
        </div>

        <textarea
          value={newPostText}
          onChange={(e) => setNewPostText(e.target.value)}
          placeholder="Share a break highlight or match challenge..."
          rows={3}
          className="w-full p-4 rounded-2xl border border-red-200 dark:border-[#4A3A34] bg-[#FAF6F0] dark:bg-[#0F0C0B] text-[#1F1A17] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#9E1B24] resize-none"
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleCreatePost}
            className="btn-emboss-crimson btn-emboss-sm px-5 py-2 text-xs font-bold rounded-xl flex items-center gap-2"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Publish Highlight</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {posts.map((post) => (
          <div
            key={post.id}
            className={`p-5 sm:p-6 rounded-3xl border bg-white dark:bg-[#191412] shadow-lg space-y-4 ${
              post.isAnnouncement ? 'border-amber-500/40' : 'border-red-200/80 dark:border-[#3A2D28]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FAF6F0] dark:bg-[#0F0C0B] border border-red-200 dark:border-[#3A2D28] flex items-center justify-center text-lg">
                  {post.avatar}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-serif font-bold">{post.author}</span>
                    {post.verifiedTier === 1 && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                    {post.verifiedTier === 2 && <ShieldCheck className="w-4 h-4 text-amber-500" />}
                    {post.isAnnouncement && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500 text-neutral-950 text-[10px] font-mono font-bold">
                        Announcement
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-neutral-400 dark:text-[#9A8B7E]">Club Member</span>
                </div>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleDeletePost(post.id)}
                  className="btn-emboss-surface btn-emboss-sm p-2 rounded-xl text-red-500"
                  title="Remove Post"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <p className="text-xs md:text-sm text-neutral-800 dark:text-[#E8DFD4] leading-relaxed">{post.content}</p>

            <div className="pt-3 border-t border-red-100 dark:border-[#2C221E] flex items-center justify-between text-xs text-neutral-600 dark:text-[#C4B5A7]">
              <button
                type="button"
                onClick={() => handleLike(post.id)}
                className="btn-emboss-surface btn-emboss-sm px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-semibold"
              >
                <Heart className="w-4 h-4 text-red-500 fill-red-500/20" />
                <span>{post.likes} Likes</span>
              </button>
              <div className="flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-neutral-400" />
                <span>{post.comments.length} Comments</span>
              </div>
            </div>

            {post.comments.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-red-50 dark:border-[#2C221E]">
                {post.comments.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl bg-[#FAF6F0] dark:bg-[#0F0C0B] border border-red-100 dark:border-[#3A2D28] text-xs"
                  >
                    <strong className="font-serif">{c.author}:</strong>{' '}
                    <span className="text-neutral-700 dark:text-[#D5C9BC]">{c.text}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <input
                type="text"
                value={newCommentText[post.id] || ''}
                onChange={(e) => setNewCommentText({ ...newCommentText, [post.id]: e.target.value })}
                placeholder="Write a reply..."
                className="flex-1 px-3 py-2 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FAF6F0] dark:bg-[#0F0C0B] text-[#1F1A17] dark:text-[#F5EFE6] text-xs focus:outline-none focus:border-[#9E1B24]"
              />
              <button
                type="button"
                onClick={() => handleAddComment(post.id)}
                className="btn-emboss-crimson btn-emboss-sm px-4 py-2 text-xs rounded-xl font-bold"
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
