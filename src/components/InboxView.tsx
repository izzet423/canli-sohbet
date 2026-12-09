import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  Gift,
  Heart,
  Image as ImageIcon,
  Mic,
  Pause,
  Phone,
  Play,
  Plus,
  Send,
  Square,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { DmVideoCallModal } from './DmVideoCallModal';
import type {
  ChatThread,
  DirectChatMessage,
  GiftDefinition,
  InboxFriend,
  InboxNotification,
  StoryItem,
  UserProfile,
} from '../types/pultok';
import { GiftDrawerSheet } from './GiftDrawerSheet';

interface InboxViewProps {
  currentUser: UserProfile;
  friends: InboxFriend[];
  notifications: InboxNotification[];
  threads: ChatThread[];
  activeFriendId: string | null;
  onSelectFriend: (friendId: string | null) => void;
  onMarkNotificationsRead: () => void;
  onSendMessage: (
    friendId: string,
    payload: {
      text: string;
      mediaType: DirectChatMessage['mediaType'];
      mediaUrl?: string;
      audioDurationSec?: number;
    }
  ) => void;
  onSendChatGift: (friendId: string, gift: GiftDefinition) => boolean;
  onOpenWallet: () => void;
  stories?: StoryItem[];
  onUpdateMyStory?: (noteText: string) => void;
  giftCatalog?: GiftDefinition[];
}

export const InboxView: React.FC<InboxViewProps> = ({
  currentUser,
  friends,
  notifications,
  threads,
  activeFriendId,
  onSelectFriend,
  onMarkNotificationsRead,
  onSendMessage,
  onSendChatGift,
  onOpenWallet,
  stories = [],
  onUpdateMyStory,
  giftCatalog,
}) => {
  const [messageText, setMessageText] = useState('');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [activeCallMode, setActiveCallMode] = useState<'audio' | 'video' | null>(null);
  const [showAllNotifs, setShowAllNotifs] = useState(false);
  const [isStoryEditorOpen, setIsStoryEditorOpen] = useState(false);
  const [storyDraft, setStoryDraft] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeFriend =
    friends.find((f) => f.id === activeFriendId) || null;
  const activeThread =
    threads.find((t) => t.friendId === activeFriendId) || null;

  useEffect(() => {
    if (!isRecordingVoice) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecordingVoice]);

  useEffect(() => {
    if (activeFriendId) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeFriendId, activeThread?.messages.length]);

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFriend || !messageText.trim()) return;
    onSendMessage(activeFriend.id, {
      text: messageText.trim(),
      mediaType: 'text',
    });
    setMessageText('');
  };

  const handleToggleVoiceRecord = () => {
    if (!activeFriend) return;
    if (!isRecordingVoice) {
      setIsRecordingVoice(true);
      return;
    }
    const duration = Math.max(2, recordSeconds);
    setIsRecordingVoice(false);
    onSendMessage(activeFriend.id, {
      text: 'Səsli mesaj',
      mediaType: 'audio',
      audioDurationSec: duration,
    });
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeFriend) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSendMessage(activeFriend.id, {
          text: 'Şəkil göndərdi',
          mediaType: 'image',
          mediaUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const unreadNotifCount = notifications.filter((n) => n.unread).length;

  // Thread Chat View
  if (activeFriend && activeThread) {
    return (
      <div className="fixed inset-0 z-50 h-[100dvh] w-full bg-[#0B0F19] text-white flex flex-col overflow-hidden md:static md:h-[100dvh]">
        {/* Chat Header */}
        <header className="pt-[max(12px,env(safe-area-inset-top))] px-3.5 pb-3 border-b border-white/10 bg-[#101626] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setIsRecordingVoice(false);
                onSelectFriend(null);
              }}
              aria-label="Söhbətlərə qayıt"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/8 hover:bg-white/12 flex items-center justify-center cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="relative shrink-0">
              <img
                src={activeFriend.avatarUrl}
                alt={activeFriend.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-white/15"
              />
              {activeFriend.isOnline && (
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#101626]" />
              )}
            </div>

            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
                {activeFriend.name}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {activeFriend.isOnline ? 'İndi aktivdir' : activeFriend.lastSeen}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveCallMode('audio')}
              aria-label="Səsli zəng"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-300 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Phone className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setActiveCallMode('video')}
              aria-label="Video zəng"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <Video className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsGiftOpen(true)}
              className="min-h-[40px] px-3 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Gift className="w-4 h-4" />
              <span>Hədiyyə</span>
            </button>
          </div>
        </header>

        {/* Chat Bubbles Area */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          {activeThread.messages.map((msg) => {
            const isMine = msg.senderId === currentUser.id;
            const isPlaying = playingAudioId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                {msg.mediaType === 'gift' ? (
                  <div className="max-w-[78%] rounded-2xl border border-amber-400/45 bg-gradient-to-br from-amber-500/25 via-rose-500/20 to-violet-600/25 px-4 py-3 text-center shadow-lg">
                    <div className="text-3xl leading-none mb-1">{msg.giftEmoji}</div>
                    <p className="text-xs font-extrabold text-amber-200">
                      {msg.giftName} göndərdi
                    </p>
                    <p className="text-[11px] text-amber-300/80 font-mono-num mt-0.5">
                      {msg.giftCost} Sikkə
                    </p>
                  </div>
                ) : msg.mediaType === 'image' && msg.mediaUrl ? (
                  <div
                    className={`max-w-[72%] rounded-2xl overflow-hidden border ${
                      isMine ? 'border-violet-400/40' : 'border-white/10'
                    }`}
                  >
                    <img
                      src={msg.mediaUrl}
                      alt="Göndərilmiş şəkil"
                      className="w-full max-h-60 object-cover"
                    />
                  </div>
                ) : msg.mediaType === 'audio' ? (
                  <button
                    type="button"
                    onClick={() =>
                      setPlayingAudioId((prev) => (prev === msg.id ? null : msg.id))
                    }
                    className={`min-w-[168px] max-w-[78%] rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 cursor-pointer ${
                      isMine
                        ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white'
                        : 'bg-[#171E31] border border-white/10 text-slate-100'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                      {isPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 ml-0.5" />
                      )}
                    </span>
                    <div className="flex-1 flex items-center gap-1 h-4">
                      {[40, 75, 55, 95, 60, 85, 45, 70].map((h, i) => (
                        <span
                          key={i}
                          style={{ height: `${h}%` }}
                          className={`w-1 rounded-full bg-white/80 ${
                            isPlaying ? 'animate-pulse' : ''
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-mono-num opacity-90">
                      0:{String(msg.audioDurationSec || 4).padStart(2, '0')}
                    </span>
                  </button>
                ) : (
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                      isMine
                        ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-br-sm'
                        : 'bg-[#171E31] border border-white/10 text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                )}

                <div className="flex items-center gap-1 mt-1 px-1 text-[10px] text-slate-500">
                  <span>{msg.createdAt}</span>
                  {isMine && <CheckCheck className="w-3 h-3 text-sky-400" />}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Composer: Mic + Image + Gift + Input + Send */}
        <footer className="px-3 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#101626] shrink-0">
          {isRecordingVoice && (
            <div className="mb-2 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-200 text-xs flex items-center justify-between">
              <span className="font-semibold">
                Səs yazılır · 0:{String(recordSeconds).padStart(2, '0')}
              </span>
              <span className="text-[11px]">Göndərmək üçün yenidən toxunun</span>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {/* Voice Message Icon */}
            <button
              type="button"
              onClick={handleToggleVoiceRecord}
              aria-label={isRecordingVoice ? 'Səsli mesajı göndər' : 'Səsli mesaj yaz'}
              className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                isRecordingVoice
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-white/8 text-slate-200 hover:bg-white/15'
              }`}
            >
              {isRecordingVoice ? (
                <Square className="w-4 h-4 fill-white" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </button>

            {/* Image Picker Icon */}
            <label
              aria-label="Şəkil göndər"
              className="min-w-[44px] min-h-[44px] rounded-full bg-white/8 text-slate-200 hover:bg-white/15 flex items-center justify-center cursor-pointer shrink-0"
            >
              <ImageIcon className="w-5 h-5" />
              <input
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                className="hidden"
              />
            </label>

            {/* Gift Icon */}
            <button
              type="button"
              onClick={() => setIsGiftOpen(true)}
              aria-label="Hədiyyə göndər"
              className="min-w-[44px] min-h-[44px] rounded-full bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Gift className="w-5 h-5" />
            </button>

            {/* Text Input */}
            <form onSubmit={handleSendText} className="flex-1 flex items-center gap-1.5">
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Mesaj yaz..."
                className="w-full min-h-[44px] rounded-full bg-[#0A0E19] border border-white/10 px-4 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!messageText.trim()}
                aria-label="Göndər"
                className="min-w-[44px] min-h-[44px] rounded-full bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </footer>

        <GiftDrawerSheet
          isOpen={isGiftOpen}
          recipientName={activeFriend.name}
          coins={currentUser.coins}
          gifts={giftCatalog}
          onClose={() => setIsGiftOpen(false)}
          onSendGift={(gift) => onSendChatGift(activeFriend.id, gift)}
          onOpenWallet={() => {
            setIsGiftOpen(false);
            onOpenWallet();
          }}
        />

        <DmVideoCallModal
          isOpen={activeCallMode !== null}
          friend={activeFriend}
          callMode={activeCallMode || 'video'}
          currentUserId={currentUser.id}
          currentUserAvatarUrl={currentUser.avatarUrl}
          currentUserName={currentUser.fullName}
          onClose={() => setActiveCallMode(null)}
        />
      </div>
    );
  }

  // TikTok Inbox List View
  return (
    <div className="min-h-[100dvh] w-full bg-[#0B0F19] text-white pb-24 md:pb-8">
      <header className="sticky top-0 z-20 bg-[#0B0F19]/92 backdrop-blur-lg border-b border-white/10 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <h1 className="font-display text-xl font-extrabold text-white">
            Mesajlar
          </h1>
          {unreadNotifCount > 0 && (
            <button
              type="button"
              onClick={onMarkNotificationsRead}
              className="min-h-[36px] px-3 rounded-xl bg-white/8 text-xs font-semibold text-amber-300 hover:bg-white/12 cursor-pointer"
            >
              Hamısını oxunmuş et
            </button>
          )}
        </div>
      </header>

      <div className="max-w-3xl mx-auto space-y-5 pt-4">
        {/* 1. Top Horizontal Active Friends / Notes & Stories Strip */}
        <section aria-label="Aktiv dostlar və qeydlər" className="space-y-2.5">
          <div className="flex items-start gap-4 overflow-x-auto no-scrollbar px-4 pb-1">
            {onUpdateMyStory && (
              <button
                type="button"
                onClick={() => {
                  const myExisting = stories.find((s) => s.userId === currentUser.id);
                  setStoryDraft(myExisting?.noteText || '');
                  setIsStoryEditorOpen((prev) => !prev);
                }}
                className="flex flex-col items-center gap-1.5 w-[72px] shrink-0 cursor-pointer group"
              >
                <div className="relative">
                  <div className="mb-1 px-2 py-0.5 rounded-xl bg-amber-400/15 border border-amber-400/35 text-[10px] text-amber-200 truncate max-w-[74px] text-center shadow">
                    {stories.find((s) => s.userId === currentUser.id)?.noteText ||
                      'Qeyd yaz'}
                  </div>
                  <div className="w-14 h-14 mx-auto rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-violet-500">
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.fullName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover border-2 border-[#0B0F19]"
                    />
                  </div>
                  <span className="absolute bottom-0 right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 border-2 border-[#0B0F19] flex items-center justify-center">
                    <Plus className="w-3 h-3 stroke-[3]" />
                  </span>
                </div>
                <span className="text-[11px] font-medium text-amber-200 truncate max-w-full">
                  Hekayəm
                </span>
              </button>
            )}

            {stories
              .filter((s) => s.userId !== currentUser.id && !friends.some((f) => f.id === s.userId))
              .map((story) => (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => onSelectFriend(story.userId)}
                  className="flex flex-col items-center gap-1.5 w-[72px] shrink-0 cursor-pointer group"
                >
                  <div className="relative">
                    <div className="mb-1 px-2 py-0.5 rounded-xl bg-[#182034] border border-white/10 text-[10px] text-slate-200 truncate max-w-[74px] text-center shadow">
                      {story.noteText}
                    </div>
                    <div className="w-14 h-14 mx-auto rounded-full p-0.5 bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500">
                      <img
                        src={story.avatarUrl}
                        alt={story.userName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover border-2 border-[#0B0F19]"
                      />
                    </div>
                    {story.isOnline && (
                      <span className="absolute bottom-0 right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#0B0F19]" />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-200 truncate max-w-full group-hover:text-white">
                    {story.userName.split(' ')[0]}
                  </span>
                </button>
              ))}

            {friends.map((friend) => {
              const liveStory = stories.find((s) => s.userId === friend.id);
              return (
                <button
                  key={friend.id}
                  type="button"
                  onClick={() => onSelectFriend(friend.id)}
                  className="flex flex-col items-center gap-1.5 w-[72px] shrink-0 cursor-pointer group"
                >
                  <div className="relative">
                    {/* Note Bubble */}
                    <div className="mb-1 px-2 py-0.5 rounded-xl bg-[#182034] border border-white/10 text-[10px] text-slate-200 truncate max-w-[74px] text-center shadow">
                      {liveStory?.noteText || friend.noteText}
                    </div>
                    <div className="w-14 h-14 mx-auto rounded-full p-0.5 bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500">
                      <img
                        src={friend.avatarUrl}
                        alt={friend.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover border-2 border-[#0B0F19]"
                      />
                    </div>
                    {friend.isOnline && (
                      <span className="absolute bottom-0 right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#0B0F19]" />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-200 truncate max-w-full group-hover:text-white">
                    {friend.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {isStoryEditorOpen && onUpdateMyStory && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!storyDraft.trim()) return;
                onUpdateMyStory(storyDraft.trim());
                setIsStoryEditorOpen(false);
                setStoryDraft('');
              }}
              className="mx-4 p-2.5 rounded-2xl bg-[#121728] border border-amber-400/35 flex items-center gap-2"
            >
              <input
                type="text"
                maxLength={40}
                value={storyDraft}
                onChange={(e) => setStoryDraft(e.target.value)}
                placeholder="Canlı hekayə qeydi paylaş (məs: Yayımdayam! 🔥)"
                className="flex-1 min-h-[40px] rounded-xl bg-[#0A0F1D] border border-white/10 px-3 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!storyDraft.trim()}
                className="min-h-[40px] px-3.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold disabled:opacity-45 cursor-pointer"
              >
                Paylaş
              </button>
              <button
                type="button"
                onClick={() => setIsStoryEditorOpen(false)}
                aria-label="Bağla"
                className="min-w-[36px] min-h-[36px] rounded-xl bg-white/8 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          )}
        </section>

        {/* 2. Notification Boxes (TikTok Inbox Activity Rows) */}
        <section className="px-4 space-y-2" aria-label="Bildirişlər">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-400">Bildiriş Qutuları</h2>
            {notifications.length > 2 && (
              <button
                type="button"
                onClick={() => setShowAllNotifs((prev) => !prev)}
                className="text-xs font-semibold text-amber-300 cursor-pointer"
              >
                {showAllNotifs ? 'Gizlət' : 'Hamısı'}
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121728] divide-y divide-white/8 overflow-hidden">
            {(showAllNotifs ? notifications : notifications.slice(0, 3)).map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={onMarkNotificationsRead}
                className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    notif.type === 'like'
                      ? 'bg-rose-500/20 text-rose-400'
                      : notif.type === 'follow'
                      ? 'bg-sky-500/20 text-sky-400'
                      : notif.type === 'gift'
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'bg-violet-500/20 text-violet-300'
                  }`}
                >
                  {notif.type === 'like' ? (
                    <Heart className="w-5 h-5" />
                  ) : notif.type === 'follow' ? (
                    <UserPlus className="w-5 h-5" />
                  ) : notif.type === 'gift' ? (
                    <Gift className="w-5 h-5" />
                  ) : (
                    <Bell className="w-5 h-5" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm font-bold text-white truncate">
                      {notif.title}
                    </p>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {notif.timeLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-0.5">
                    {notif.body}
                  </p>
                </div>

                {notif.unread && (
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                )}
              </button>
            ))}
          </div>
        </section>

        {/* 3. Direct Chat Threads List with Unread Badge */}
        <section className="px-4 space-y-2" aria-label="Söhbətlər">
          <h2 className="text-xs font-bold text-slate-400">Söhbətlər</h2>

          <div className="space-y-1.5">
            {friends.map((friend) => {
              const thread = threads.find((t) => t.friendId === friend.id);
              const lastMsg = thread?.messages[thread.messages.length - 1];
              const unread = thread?.unreadCount || 0;

              return (
                <button
                  key={friend.id}
                  type="button"
                  onClick={() => onSelectFriend(friend.id)}
                  className="w-full min-h-[68px] rounded-2xl border border-white/8 bg-[#121728] hover:border-white/20 px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="relative shrink-0">
                    <img
                      src={friend.avatarUrl}
                      alt={friend.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border border-white/10"
                    />
                    {friend.isOnline && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#121728]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-white truncate">
                        {friend.name}
                      </p>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {lastMsg?.createdAt || friend.lastSeen}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p
                        className={`text-xs truncate ${
                          unread > 0 ? 'text-white font-semibold' : 'text-slate-400'
                        }`}
                      >
                        {lastMsg
                          ? lastMsg.mediaType === 'gift'
                            ? `${lastMsg.giftEmoji || '🎁'} ${lastMsg.giftName}`
                            : lastMsg.mediaType === 'audio'
                            ? '🎤 Səsli mesaj'
                            : lastMsg.mediaType === 'image'
                            ? '🖼️ Şəkil'
                            : lastMsg.text
                          : 'Yeni söhbətə başla'}
                      </p>

                      {unread > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold flex items-center justify-center tabular-nums shrink-0">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
