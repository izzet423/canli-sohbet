import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Timer, XCircle } from 'lucide-react';
import { AZ_QUIZ_QUESTIONS, type QuizQuestion } from '../../data/mockData';
import { soundFX } from '../../lib/sound';

interface QuizBattleGameProps {
  onEarnCoins: (amount: number, source: string) => void;
}

const ROUND_SIZE = 5;
const QUESTION_SECONDS = 15;

export const QuizBattleGame: React.FC<QuizBattleGameProps> = ({ onEarnCoins }) => {
  const [phase, setPhase] = useState<'IDLE' | 'PLAYING' | 'FINISHED'>('IDLE');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(QUESTION_SECONDS);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [earnedTotal, setEarnedTotal] = useState(0);

  const startQuiz = () => {
    const shuffled = [...AZ_QUIZ_QUESTIONS]
      .sort(() => Math.random() - 0.5)
      .slice(0, ROUND_SIZE);
    setQuestions(shuffled);
    setCurrentIdx(0);
    setTimeLeft(QUESTION_SECONDS);
    setSelectedOption(null);
    setCorrectCount(0);
    setStreak(0);
    setEarnedTotal(0);
    setPhase('PLAYING');
    soundFX.playTick();
  };

  useEffect(() => {
    if (phase !== 'PLAYING' || selectedOption !== null) return;
    if (timeLeft <= 0) {
      handleAnswer(-1);
      return;
    }
    const timer = window.setTimeout(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timeLeft, selectedOption]);

  const handleAnswer = (idx: number) => {
    if (selectedOption !== null || !questions[currentIdx]) return;
    setSelectedOption(idx);
    const isCorrect = idx === questions[currentIdx].correctIndex;

    let roundPoints = 0;
    if (isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
      roundPoints = nextStreak >= 3 ? 35 : 25;
      setEarnedTotal((prev) => prev + roundPoints);
      soundFX.playCoin();
    } else {
      setStreak(0);
      soundFX.playError();
    }

    window.setTimeout(() => {
      if (currentIdx + 1 < questions.length) {
        setCurrentIdx((i) => i + 1);
        setSelectedOption(null);
        setTimeLeft(QUESTION_SECONDS);
      } else {
        setPhase('FINISHED');
        const finalReward = earnedTotal + roundPoints;
        if (finalReward > 0) {
          soundFX.playWin();
          onEarnCoins(finalReward, 'Bilik Viktorinası (Quiz Battle)');
        }
      }
    }, 950);
  };

  if (phase === 'IDLE') {
    return (
      <div className="max-w-xl mx-auto text-center py-6 space-y-5">
        <div>
          <p className="text-xs font-medium text-sky-400">Bilik və Bacarıq Yarışı · Reklamsız</p>
          <h3 className="font-display text-2xl font-bold text-white mt-1">
            Bilik Viktorinası (Quiz Battle)
          </h3>
          <p className="text-sm text-slate-400 mt-2 leading-relaxed">
            5 suala 15 saniyəlik limitlə cavab verin. Hər doğru cavab +25 PulTok Sikkəsi, 3+
            ardıcıl doğru cavab isə +35 PulTok Sikkəsi (Reytinq Xalı) qazandırır.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 text-left rounded-xl border border-white/10 bg-[#0B0F19] p-3 sm:p-4">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">Suallar</p>
            <p className="font-mono-num text-sm sm:text-base font-bold text-white truncate">5 Sual</p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">Vaxt</p>
            <p className="font-mono-num text-sm sm:text-base font-bold text-white truncate">15 san/sual</p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">Maks. Qazanc</p>
            <p className="font-mono-num text-sm sm:text-base font-bold text-amber-400 truncate">155 Sikkə</p>
          </div>
        </div>

        <button
          type="button"
          onClick={startQuiz}
          className="px-7 py-3.5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 transition-colors inline-flex items-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Viktorinaya Başla</span>
        </button>
      </div>
    );
  }

  if (phase === 'FINISHED') {
    return (
      <div className="max-w-lg mx-auto text-center py-6 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-400">Tur Tamamlandı</p>
          <h3 className="font-display text-2xl font-bold text-white">
            {earnedTotal > 0 ? `+${earnedTotal} Sikkə Qazandınız!` : 'Yenidən Cəhd Edin'}
          </h3>
          <p className="text-sm text-slate-400">
            {ROUND_SIZE} sualdan {correctCount} doğru cavab verdiniz.
            {earnedTotal > 0 ? ' Sikkələr balansınıza köçürüldü.' : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={startQuiz}
          className="px-6 py-3 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 transition-colors inline-flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Yenidən Oyna</span>
        </button>
      </div>
    );
  }

  const q = questions[currentIdx];

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-mono-num text-slate-300 font-medium">
          Sual {currentIdx + 1} / {ROUND_SIZE} · {q.category}
        </span>
        <div className="flex items-center gap-4">
          <span className="font-mono-num text-amber-400 font-semibold">
            Qazanc: +{earnedTotal} Sikkə
          </span>
          <span
            className={`font-mono-num inline-flex items-center gap-1 font-semibold ${
              timeLeft <= 5 ? 'text-rose-400' : 'text-sky-400'
            }`}
          >
            <Timer className="w-4 h-4" />
            {timeLeft}s
          </span>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="h-1.5 w-full rounded-full bg-[#0B0F19] overflow-hidden">
        <div
          className={`h-full transition-all duration-1000 linear ${
            timeLeft <= 5 ? 'bg-rose-500' : 'bg-sky-400'
          }`}
          style={{ width: `${(timeLeft / QUESTION_SECONDS) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-5 sm:p-6">
        <h3 className="font-display text-lg sm:text-xl font-semibold text-white leading-snug">
          {q.question}
        </h3>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {q.options.map((opt, i) => {
            const isPicked = selectedOption === i;
            const isCorrect = i === q.correctIndex;
            let btnStyle =
              'border-white/10 bg-[#131A2A] text-slate-200 hover:border-amber-400/50 hover:text-white';

            if (selectedOption !== null) {
              if (isCorrect) {
                btnStyle = 'border-emerald-400 bg-emerald-500/15 text-emerald-300';
              } else if (isPicked) {
                btnStyle = 'border-rose-400 bg-rose-500/15 text-rose-300';
              } else {
                btnStyle = 'border-white/5 bg-[#131A2A]/50 text-slate-500';
              }
            }

            return (
              <button
                key={i}
                type="button"
                onClick={() => handleAnswer(i)}
                disabled={selectedOption !== null}
                className={`p-4 rounded-xl border text-left text-sm font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${btnStyle}`}
              >
                <span>{opt}</span>
                {selectedOption !== null && isCorrect && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                {selectedOption !== null && isPicked && !isCorrect && (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
