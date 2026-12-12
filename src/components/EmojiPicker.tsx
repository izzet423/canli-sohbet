import React, { useState } from 'react';

interface EmojiPickerProps {
  onSelectEmoji: (emoji: string) => void;
  onClose?: () => void;
  className?: string;
}

const EMOJI_CATEGORIES = [
  {
    name: 'Üzlər & Emosiya',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '😎', '🤓', '🧐']
  },
  {
    name: 'Ürəklər & Sevgi',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '💌', '💋', '💍', '💎', '🌹', '🥀', '🌷', '🌸', '💐', '🌺', '🌻', '🌼']
  },
  {
    name: 'Əl İşarələri & Jestlər',
    emojis: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪']
  },
  {
    name: 'Hədiyyələr & Pul',
    emojis: ['🎁', '📦', '🎈', '🎉', '🎊', '🎀', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '👑', '🪙', '💵', '💶', '💷', '💴', '💳', '💎', '🔥', '⭐', '🌟', '✨', '⚡', '💥']
  },
  {
    name: 'Heyvanlar & Təbiət',
    emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐢', '🐍', '🦎', '🦖', '🦕']
  }
];

export const EmojiPicker: React.FC<EmojiPickerProps> = ({ onSelectEmoji, onClose, className = '' }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const currentCategory = EMOJI_CATEGORIES[activeTab];
  const filteredEmojis = searchQuery.trim()
    ? EMOJI_CATEGORIES.flatMap((c) => c.emojis).filter((em) => em.includes(searchQuery))
    : currentCategory.emojis;

  return (
    <div className={`flex flex-col bg-slate-900/95 backdrop-blur-2xl border border-purple-500/30 rounded-2xl shadow-2xl overflow-hidden w-80 max-w-[90vw] z-50 text-white ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-purple-500/20 bg-purple-950/40">
        <div className="flex items-center gap-2">
          <span className="text-lg">😊</span>
          <span className="text-xs font-bold tracking-wide text-purple-200">PulTok Smayliklər</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            ✕
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="p-2 border-b border-purple-500/15">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Smaylik axtar..."
          className="w-full px-3 py-1.5 bg-black/40 border border-purple-500/30 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-purple-400 transition"
        />
      </div>

      {/* Emoji Grid */}
      <div className="p-3 h-52 overflow-y-auto grid grid-cols-7 gap-1.5 scrollbar-thin scrollbar-thumb-purple-500/40">
        {filteredEmojis.map((em, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectEmoji(em)}
            className="w-9 h-9 flex items-center justify-center text-xl hover:bg-purple-600/30 hover:scale-125 rounded-xl transition duration-150 active:scale-95"
          >
            {em}
          </button>
        ))}
      </div>

      {/* Category Tabs */}
      {!searchQuery && (
        <div className="flex items-center justify-around px-2 py-2 border-t border-purple-500/20 bg-slate-950/80">
          {EMOJI_CATEGORIES.map((cat, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveTab(idx)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                activeTab === idx
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {cat.name.split(' ')[0]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
