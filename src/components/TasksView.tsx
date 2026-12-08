import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  ExternalLink,
  Play,
  UserPlus,
  X,
  Youtube,
} from 'lucide-react';
import type { AdSenseConfig, UserProfile, YouTubeTask } from '../types/pultok';
import { AdSenseBanner } from './AdSenseBanner';

interface TasksViewProps {
  profile: UserProfile;
  tasks: YouTubeTask[];
  completedTaskIds: string[];
  adSenseConfig: AdSenseConfig;
  onCompleteTask: (task: YouTubeTask) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function extractYouTubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.replace('/', '') || null;
    }
    const v = parsed.searchParams.get('v');
    if (v) return v;
    if (parsed.pathname.includes('/shorts/')) {
      return parsed.pathname.split('/shorts/')[1]?.split('/')[0] || null;
    }
    return null;
  } catch {
    return null;
  }
}

export const TasksView: React.FC<TasksViewProps> = ({
  profile,
  tasks,
  completedTaskIds,
  adSenseConfig,
  onCompleteTask,
  onNotify,
}) => {
  const [activeTask, setActiveTask] = useState<YouTubeTask | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [subTimerStarted, setSubTimerStarted] = useState(false);

  const referralUrl = `https://pultok.com/?ref=${profile.username}`;

  useEffect(() => {
    if (!activeTask) return;
    if (activeTask.type === 'subscribe' && !subTimerStarted) return;
    if (secondsLeft <= 0) return;

    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [activeTask, secondsLeft, subTimerStarted]);

  const handleStartTask = (task: YouTubeTask) => {
    if (completedTaskIds.includes(task.id)) return;
    setActiveTask(task);
    setSecondsLeft(task.durationSeconds);
    setSubTimerStarted(task.type === 'watch');
  };

  const handleClaimReward = () => {
    if (!activeTask || secondsLeft > 0) return;
    onCompleteTask(activeTask);
    setActiveTask(null);
  };

  const handleCopyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      onNotify('Dəvət linkiniz kopyalandı! Dostlarınızla paylaşaraq +20 Sikkə qazanın.', 'success');
    } catch {
      onNotify(`Dəvət linkiniz: ${referralUrl}`, 'success');
    }
  };

  const videoId = activeTask ? extractYouTubeVideoId(activeTask.youtubeUrl) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-16">
      {/* Main Tasks List */}
      <div className="lg:col-span-8 space-y-6 min-w-0">
        <section className="rounded-2xl border border-white/10 bg-[#131A2A] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-red-400">
                Zenflux AI YouTube Tapşırıqları · PulTok Sikkəsi (Reytinq Xalı)
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Tapşırıqlar Bölməsi
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Zenflux AI və tərəfdaş YouTube videolarını izləyin və ya kanallara abunə olun —
                tamamladığınız hər tapşırıq reytinq balansınıza PulTok Sikkəsi əlavə edir.
              </p>
            </div>
            <div className="px-4 py-2.5 rounded-xl border border-amber-400/30 bg-[#0B0F19] shrink-0">
              <p className="text-xs text-slate-400">Tamamlanan</p>
              <p className="font-mono-num text-lg font-bold text-amber-400">
                {completedTaskIds.length} / {tasks.length}
              </p>
            </div>
          </div>
        </section>

        {/* YouTube Tasks Cards */}
        <section className="space-y-3">
          {tasks.map((task) => {
            const done = completedTaskIds.includes(task.id);
            const isWatch = task.type === 'watch';
            return (
              <article
                key={task.id}
                className="rounded-2xl border border-white/10 bg-[#131A2A] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-400/30'
                        : 'bg-red-500/15 text-red-400 border border-red-400/30'
                    }`}
                  >
                    <Youtube className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="text-slate-200 font-medium">{task.channelName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{isWatch ? `${task.durationSeconds} san izlə` : 'Kanal abunəliyi'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-amber-400 font-semibold">
                        +{task.rewardCoins} Sikkə
                      </span>
                    </div>
                    <h2 className="font-display text-base sm:text-lg font-semibold text-white truncate">
                      {task.title}
                    </h2>
                  </div>
                </div>

                <div className="shrink-0">
                  {done ? (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Tamamlandı</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStartTask(task)}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>
                        {isWatch
                          ? `İzlə (+${task.rewardCoins} Sikkə)`
                          : `Abunə Ol (+${task.rewardCoins} Sikkə)`}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}

          {tasks.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#131A2A] p-8 text-center text-sm text-slate-400">
              Hazırda aktiv tapşırıq yoxdur. Tezliklə yeni tapşırıqlar əlavə olunacaq.
            </div>
          )}
        </section>
      </div>

      {/* Side Menu: Referral Invite + AdSense Banner */}
      <div className="lg:col-span-4 space-y-5 min-w-0">
        <section className="rounded-2xl border border-amber-400/30 bg-[#131A2A] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="font-display text-lg font-bold text-white">Dostunu Dəvət Et</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Unikal dəvət linkinizi paylaşın. Linkinizlə qoşulan hər dostunuza görə balansınıza{' '}
            <strong className="text-amber-300">+20 Sikkə</strong> əlavə olunur.
          </p>

          <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3 flex items-center justify-between gap-2 min-w-0">
            <code className="font-mono-num text-xs text-slate-200 truncate min-w-0">{referralUrl}</code>
            <button
              type="button"
              onClick={handleCopyReferral}
              className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Linki Kopyala</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3">
              <p className="text-[11px] text-slate-400">Dəvət sayı</p>
              <p className="font-mono-num text-lg font-bold text-white">
                {profile.referralCount} dost
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3">
              <p className="text-[11px] text-slate-400">Dəvət qazancı</p>
              <p className="font-mono-num text-lg font-bold text-amber-400">
                +{profile.referralCoinsEarned} Sikkə
              </p>
            </div>
          </div>
        </section>

        {/* Side Menu Bottom AdSense Banner */}
        <AdSenseBanner config={adSenseConfig} variant="sidebar" />
      </div>

      {/* Active Task Watch / Subscribe Modal */}
      {activeTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#131A2A] overflow-hidden shadow-2xl">
            <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-red-400 font-medium">{activeTask.channelName}</p>
                <h3 className="font-display text-lg font-bold text-white">{activeTask.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTask(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
                aria-label="Bağla"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {activeTask.type === 'watch' && videoId ? (
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/10 bg-black">
                  <iframe
                    src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
                    title={activeTask.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-6 text-center space-y-3">
                  <Youtube className="w-10 h-10 text-red-500 mx-auto" />
                  <p className="text-sm text-slate-300">
                    {activeTask.type === 'subscribe'
                      ? 'Aşağıdakı düymə ilə kanalı yeni pəncərədə açıb abunə olun, sonra təsdiq gözləyin.'
                      : 'Videonu açın və 30 saniyəlik sayğac bitdikdə mükafatınızı götürün.'}
                  </p>
                  <a
                    href={activeTask.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setSubTimerStarted(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-500 transition-colors"
                  >
                    <span>YouTube-da Aç</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="flex items-center gap-2.5 text-sm min-w-0">
                  <Clock className="w-4 h-4 text-amber-400" />
                  {secondsLeft > 0 ? (
                    <span className="text-slate-300">
                      {!subTimerStarted && activeTask.type === 'subscribe' ? (
                        'Əvvəlcə "YouTube-da Aç" düyməsinə klikləyin'
                      ) : (
                        <>
                          Mükafatın açılmasına:{' '}
                          <strong className="font-mono-num text-amber-400">{secondsLeft} san</strong>
                        </>
                      )}
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-semibold">
                      Tapşırıq hazırdır! +{activeTask.rewardCoins} Sikkə ala bilərsiniz.
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={secondsLeft > 0 || !subTimerStarted}
                  onClick={handleClaimReward}
                  className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>+{activeTask.rewardCoins} Sikkə Topla</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
