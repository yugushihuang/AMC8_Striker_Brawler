import { useCallback, useEffect, useRef, useState } from 'react';
import { QUESTIONS } from './data/questions';
import {
  MatchMode,
  MatchSession,
  OPPONENTS,
  PlayerState,
  STORAGE_KEY,
  applyMatchCompletionBadges,
  applyShotResult,
  applyTwinDrillSuccess,
  buildMatchPool,
  createDefaultState,
  sanitizeLoadedState,
} from './utils/gameEngine';
import { playTone } from './utils/sound';
import { LockerRoomView } from './components/LockerRoomView';
import { DrillsView } from './components/DrillsView';
import { VaultView } from './components/VaultView';
import { PlaybookView } from './components/PlaybookView';
import { MatchArenaView } from './components/MatchArenaView';
import { MatchSummaryData, MatchSummaryView } from './components/MatchSummaryView';
import { ProfileModal, ResetConfirmModal } from './components/ProfileModal';

type AppView = 'home' | 'play' | 'summary' | 'drills' | 'vault' | 'camp';

function loadPlayerState(): PlayerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return sanitizeLoadedState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export default function App() {
  const [player, setPlayer] = useState<PlayerState>(loadPlayerState);
  const [view, setView] = useState<AppView>('home');
  const [match, setMatch] = useState<MatchSession | null>(null);
  const [summary, setSummary] = useState<MatchSummaryData | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [goalBanner, setGoalBanner] = useState<string | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  // Persist player progress cleanly
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [player]);

  const flashBanner = useCallback((text: string) => {
    setGoalBanner(text);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setGoalBanner(null);
    }, 1250);
  }, []);

  const finishMatch = useCallback(
    (activeMatch: MatchSession, currentPlayer: PlayerState) => {
      if (activeMatch.mode === 'single') {
        setMatch(null);
        setView('drills');
        return;
      }

      const updatedPlayer = applyMatchCompletionBadges(
        currentPlayer,
        activeMatch.questions.length,
        activeMatch.us,
        activeMatch.them
      );
      if (updatedPlayer !== currentPlayer) {
        setPlayer(updatedPlayer);
      }

      setSummary({
        us: activeMatch.us,
        them: activeMatch.them,
        total: activeMatch.questions.length,
        opponent: activeMatch.opponent,
        missedInVault: updatedPlayer.missedIds.length,
      });
      setMatch(null);
      setView('summary');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const startMatch = useCallback(
    (mode: MatchMode, singleQuestionId?: string) => {
      const { questions, timedSeconds } = buildMatchPool(
        mode,
        QUESTIONS,
        player.missedIds,
        singleQuestionId
      );
      if (questions.length === 0) {
        setView('vault');
        return;
      }

      const opponent = OPPONENTS[Math.floor(Math.random() * OPPONENTS.length)];
      setMatch({
        mode,
        questions,
        index: 0,
        us: 0,
        them: 0,
        opponent,
        selected: null,
        answered: false,
        stepIdx: 0,
        twinDone: false,
        timeLeft: timedSeconds,
      });
      setView('play');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [player.missedIds]
  );

  // Support ?autostart=1 for instant match launch
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startMatch('league');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Countdown timer for Timed Mini-Exam
  useEffect(() => {
    if (view !== 'play' || !match || match.timeLeft <= 0) return;
    const id = window.setInterval(() => {
      setMatch((prev) => {
        if (!prev || prev.timeLeft <= 0) return prev;
        if (prev.timeLeft === 1) {
          window.setTimeout(() => finishMatch(prev, player), 0);
          return { ...prev, timeLeft: 0 };
        }
        return { ...prev, timeLeft: prev.timeLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [view, match?.timeLeft, match, finishMatch, player]);

  const handleSelectOption = (idx: number) => {
    setMatch((prev) => {
      if (!prev || prev.answered) return prev;
      return { ...prev, selected: idx };
    });
  };

  const handleSubmitAnswer = () => {
    if (!match || match.selected === null || match.answered) return;
    const q = match.questions[match.index];
    const { nextState, isCorrect } = applyShotResult(player, q, match.selected, QUESTIONS);
    setPlayer(nextState);

    setMatch((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        answered: true,
        us: isCorrect ? prev.us + 1 : prev.us,
        them: isCorrect ? prev.them : prev.them + 1,
      };
    });

    if (isCorrect) {
      playTone('goal', nextState.sound);
      flashBanner(
        nextState.streak >= 3 ? `${nextState.streak}x STREAK GOAL!` : 'GOAL SCORED!'
      );
    } else {
      playTone('miss', nextState.sound);
    }
  };

  const handleNextQuestion = () => {
    if (!match) return;
    if (match.index + 1 < match.questions.length) {
      setMatch({
        ...match,
        index: match.index + 1,
        selected: null,
        answered: false,
        stepIdx: 0,
        twinDone: false,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      finishMatch(match, player);
    }
  };

  const handleExitMatch = () => {
    setMatch(null);
    setView('home');
  };

  const handleStepCorrect = () => {
    playTone('step', player.sound);
  };

  const handleTwinSolved = (isComeback: boolean) => {
    const nextState = applyTwinDrillSuccess(player, isComeback, QUESTIONS);
    setPlayer(nextState);
    playTone('goal', nextState.sound);
    flashBanner(isComeback ? 'COMEBACK GOAL!' : 'BONUS GOAL!');
  };

  const handleToggleSound = () => {
    setPlayer((prev) => ({ ...prev, sound: !prev.sound }));
  };

  const handleSaveProfile = (name: string, num: number) => {
    setPlayer((prev) => ({ ...prev, name, num }));
  };

  const handleConfirmReset = () => {
    setPlayer(createDefaultState());
    setResetOpen(false);
  };

  const navigate = (nextView: AppView) => {
    if (nextView !== 'play') setMatch(null);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    setGoalBanner(null);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: { id: AppView; label: string; count?: number }[] = [
    { id: 'home', label: 'Locker Room' },
    { id: 'drills', label: 'Skill Drills' },
    { id: 'vault', label: 'VAR Film Room', count: player.missedIds.length },
    { id: 'camp', label: 'Playbook' },
  ];

  return (
    <div className="min-h-screen bg-[#0B1218] text-slate-100">
      {/* Non-blocking Goal Celebration Banner */}
      {goalBanner && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed right-4 top-20 z-50 sm:right-6"
        >
          <div className="animate-goal-pop rounded-xl border border-amber-400/50 bg-[#0B1218]/95 px-5 py-2.5 font-display text-2xl font-bold tracking-wider text-amber-300 shadow-2xl">
            {goalBanner}
          </div>
        </div>
      )}

      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1218]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-2.5 sm:gap-8 sm:px-6 sm:py-3.5">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-2xl font-bold tracking-tight text-white transition-colors hover:text-emerald-300 whitespace-nowrap shrink-0"
          >
            STRIKER AMC 8
          </button>

          {/* Zone 2: 4 Clean Single-Line Navigation Links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="ml-1.5 font-mono text-xs font-semibold text-amber-400 tabular-nums">
                      ({item.count})
                    </span>
                  )}
                  {active && (
                    <span
                      className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-emerald-400"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <button
            type="button"
            onClick={() => startMatch('league')}
            className="inline-flex h-10 items-center rounded-lg bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
          >
            Kick Off Match
          </button>
        </div>

        {/* Compact Mobile Navigation Row (stays well under 15% mobile height cap) */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center justify-between border-t border-white/5 px-4 py-2 md:hidden"
        >
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {item.label}
                {item.count !== undefined && item.count > 0 ? ` (${item.count})` : ''}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:py-9">
        {view === 'home' && (
          <LockerRoomView
            player={player}
            onStartMatch={(mode) => startMatch(mode)}
            onOpenVault={() => navigate('vault')}
            onOpenProfile={() => setProfileOpen(true)}
            onRequestReset={() => setResetOpen(true)}
            onToggleSound={handleToggleSound}
          />
        )}

        {view === 'play' && match && (
          <MatchArenaView
            match={match}
            playerName={player.name}
            soundEnabled={player.sound}
            onSelectOption={handleSelectOption}
            onSubmitAnswer={handleSubmitAnswer}
            onNextQuestion={handleNextQuestion}
            onExitMatch={handleExitMatch}
            onToggleSound={handleToggleSound}
            onStepCorrect={handleStepCorrect}
            onTwinSolved={handleTwinSolved}
          />
        )}

        {view === 'summary' && summary && (
          <MatchSummaryView
            summary={summary}
            onPlayAgain={(mode) => startMatch(mode)}
            onOpenVault={() => navigate('vault')}
            onBackHome={() => navigate('home')}
          />
        )}

        {view === 'drills' && (
          <DrillsView
            player={player}
            onSelectQuestion={(id) => startMatch('single', id)}
          />
        )}

        {view === 'vault' && (
          <VaultView
            player={player}
            onStartMatch={(mode) => startMatch(mode)}
            onSelectQuestion={(id) => startMatch('single', id)}
          />
        )}

        {view === 'camp' && <PlaybookView />}
      </main>

      <ProfileModal
        open={profileOpen}
        initialName={player.name}
        initialNum={player.num}
        onClose={() => setProfileOpen(false)}
        onSave={handleSaveProfile}
      />

      <ResetConfirmModal
        open={resetOpen}
        onCancel={() => setResetOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
