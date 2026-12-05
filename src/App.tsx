import { useCallback, useEffect, useRef, useState } from 'react';
import { AMCQuestion, Difficulty, QUESTIONS, Topic } from './data/questions';
import {
  BrawlGameMode,
  MatchMode,
  MatchSession,
  OPPONENTS,
  PlayerState,
  STORAGE_KEY,
  UnlockTierRequirement,
  applyMatchCompletionBadges,
  applyShotResult,
  applyTwinDrillSuccess,
  buildMatchPool,
  computeHonorRollReadiness,
  createDefaultState,
  evaluateBadges,
  getAccuracyPercent,
  getModeUnlockStatuses,
  sanitizeLoadedState,
} from './utils/gameEngine';
import { buildSyllabusUnitDrill, computeSyllabusProgress } from './utils/syllabusEngine';
import { playTone } from './utils/sound';
import { BrawlBallArena } from './components/BrawlBallArena';
import { LoginScreen } from './components/LoginScreen';
import { TrainingDrawer, TrainingDrawerTab } from './components/TrainingDrawer';
import { MatchArenaView } from './components/MatchArenaView';
import { MatchSummaryData, MatchSummaryView } from './components/MatchSummaryView';
import { ProfileModal, ResetConfirmModal } from './components/ProfileModal';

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
  const [trainingTab, setTrainingTab] = useState<TrainingDrawerTab | null>(null);
  const [quizSession, setQuizSession] = useState<MatchSession | null>(null);
  const [quizSummary, setQuizSummary] = useState<MatchSummaryData | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [newlyUnlockedMode, setNewlyUnlockedMode] = useState<BrawlGameMode | null>(null);
  const [exitToArenaSeq, setExitToArenaSeq] = useState(0);
  const [autostart] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  });
  const [loggedIn, setLoggedIn] = useState(autostart);
  const recentQuizIdsRef = useRef<string[]>(
    (() => {
      try {
        const raw = sessionStorage.getItem('striker_recent_quiz_ids');
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
      } catch {
        return [];
      }
    })()
  );

  const recordRecentQuizIds = useCallback((ids: string[]) => {
    const next = [...ids, ...recentQuizIdsRef.current.filter((x) => !ids.includes(x))].slice(0, 50);
    recentQuizIdsRef.current = next;
    try {
      sessionStorage.setItem('striker_recent_quiz_ids', JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleExitToArena = useCallback(() => {
    setQuizSession(null);
    setQuizSummary(null);
    setTrainingTab(null);
    setProfileOpen(false);
    setResetOpen(false);
    setExitToArenaSeq((n) => n + 1);
  }, []);

  // Countdown timer for timed AMC 8 drills & 40-minute 25-Q Mock Exam (pauses while studying explanation)
  const isTimedQuizRunning = Boolean(quizSession && quizSession.timeLeft > 0 && !quizSession.answered);
  useEffect(() => {
    if (!isTimedQuizRunning) return;
    const id = window.setInterval(() => {
      setQuizSession((prev) => {
        if (!prev || prev.answered || prev.timeLeft <= 0) return prev;
        const nextLeft = prev.timeLeft - 1;
        if (nextLeft <= 0) {
          setQuizSummary({
            mode: prev.mode,
            us: prev.us,
            them: prev.them,
            total: prev.questions.length,
            opponent: prev.opponent,
            missedInVault: player.missedIds.length,
            timedOut: true,
          });
          return null;
        }
        return { ...prev, timeLeft: nextLeft };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isTimedQuizRunning, player.missedIds.length]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [player]);

  const handleToggleSound = useCallback(() => {
    setPlayer((prev) => ({ ...prev, sound: !prev.sound }));
  }, []);

  // In-Brawl-Match AMC 8 challenge attempt handler
  const handleAmcAttempt = useCallback(
    (question: AMCQuestion, selectedIdx: number): boolean => {
      const isCorrect = selectedIdx === question.answer;
      setPlayer((prev) => {
        const res = applyShotResult(prev, question, selectedIdx, QUESTIONS);
        if (res.newlyUnlockedModes.length > 0) {
          setNewlyUnlockedMode(res.newlyUnlockedModes[0]);
        }
        return res.nextState;
      });
      playTone(isCorrect ? 'goal' : 'miss', player.sound);
      return isCorrect;
    },
    [player.sound]
  );

  const handleAmcStepCorrect = useCallback(() => {
    playTone('step', player.sound);
  }, [player.sound]);

  const handleAmcTwinSolved = useCallback(() => {
    setPlayer((prev) => applyTwinDrillSuccess(prev, true, QUESTIONS));
    playTone('goal', player.sound);
  }, [player.sound]);

  // Award match completion XP cleanly without distorting AMC 8 math accuracy (goals / attempts)
  const handleMatchGoalBonus = useCallback((won: boolean, blueScore: number) => {
    setPlayer((prev) => {
      const bonusXp = (won ? 40 : 12) + Math.min(10, blueScore) * 10;
      const draft: PlayerState = {
        ...prev,
        xp: prev.xp + bonusXp,
      };
      return {
        ...draft,
        badges: evaluateBadges(draft, undefined, QUESTIONS),
      };
    });
  }, []);

  // Launch dedicated AMC 8 Drill / Accuracy Boost / Mock Exam
  const startQuizDrill = useCallback(
    (mode: MatchMode, singleQuestionId?: string) => {
      const { questions, timedSeconds } = buildMatchPool(
        mode,
        QUESTIONS,
        player.missedIds,
        singleQuestionId,
        Math.random,
        recentQuizIdsRef.current
      );
      if (questions.length === 0) return;
      recordRecentQuizIds(questions.map((q) => q.id));
      const opponent = OPPONENTS[Math.floor(Math.random() * OPPONENTS.length)];
      setQuizSummary(null);
      setQuizSession({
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
    },
    [player.missedIds, recordRecentQuizIds]
  );

  // Launch targeted 5-question AMC 8 Syllabus Unit drill for an exact (topic, difficulty) cell
  const startSyllabusUnitDrill = useCallback(
    (topic: Topic, difficulty: Difficulty) => {
      const questions = buildSyllabusUnitDrill(
        topic,
        difficulty,
        player.solvedIds,
        player.missedIds,
        QUESTIONS,
        5,
        recentQuizIdsRef.current
      );
      if (questions.length === 0) return;
      recordRecentQuizIds(questions.map((q) => q.id));
      const opponent = OPPONENTS[Math.floor(Math.random() * OPPONENTS.length)];
      setQuizSummary(null);
      setQuizSession({
        mode: 'syllabus_unit',
        questions,
        index: 0,
        us: 0,
        them: 0,
        opponent,
        selected: null,
        answered: false,
        stepIdx: 0,
        twinDone: false,
        timeLeft: 0,
      });
    },
    [player.solvedIds, player.missedIds, recordRecentQuizIds]
  );

  const syllabus = computeSyllabusProgress(player.solvedIds, QUESTIONS);

  // Launch tier-targeted drill directly from a locked Brawl Stars mode card
  const handleStartTierDrill = useCallback(
    (requiredTier: UnlockTierRequirement) => {
      if (requiredTier === 'hard_only') {
        const hardUnit =
          syllabus.units.find((u) => u.difficulty === 'hard' && !u.cleared) ??
          syllabus.units.find((u) => u.difficulty === 'hard') ??
          syllabus.nextMission;
        startSyllabusUnitDrill(hardUnit.topic, 'hard');
        return;
      }
      if (requiredTier === 'medium_plus') {
        const medUnit =
          syllabus.units.find((u) => u.difficulty === 'medium' && !u.cleared) ??
          syllabus.units.find((u) => u.difficulty === 'medium') ??
          syllabus.nextMission;
        startSyllabusUnitDrill(medUnit.topic, 'medium');
        return;
      }
      startSyllabusUnitDrill(syllabus.nextMission.topic, syllabus.nextMission.difficulty);
    },
    [syllabus, startSyllabusUnitDrill]
  );

  const handleQuizSelect = (idx: number) => {
    setQuizSession((prev) => (prev && !prev.answered ? { ...prev, selected: idx } : prev));
  };

  const handleQuizSubmit = () => {
    if (!quizSession || quizSession.selected === null || quizSession.answered) return;
    const q = quizSession.questions[quizSession.index];
    const { nextState, isCorrect, newlyUnlockedModes } = applyShotResult(
      player,
      q,
      quizSession.selected,
      QUESTIONS
    );
    setPlayer(nextState);
    if (newlyUnlockedModes.length > 0) {
      setNewlyUnlockedMode(newlyUnlockedModes[0]);
    }
    setQuizSession((prev) =>
      prev
        ? {
            ...prev,
            answered: true,
            us: isCorrect ? prev.us + 1 : prev.us,
            them: isCorrect ? prev.them : prev.them + 1,
          }
        : null
    );
    playTone(isCorrect ? 'goal' : 'miss', nextState.sound);
  };

  const handleQuizNext = () => {
    if (!quizSession) return;
    if (quizSession.index + 1 < quizSession.questions.length) {
      setQuizSession({
        ...quizSession,
        index: quizSession.index + 1,
        selected: null,
        answered: false,
        stepIdx: 0,
        twinDone: false,
      });
    } else {
      const updated = applyMatchCompletionBadges(
        player,
        quizSession.questions.length,
        quizSession.us,
        quizSession.them
      );
      if (updated !== player) setPlayer(updated);
      setQuizSummary({
        mode: quizSession.mode,
        us: quizSession.us,
        them: quizSession.them,
        total: quizSession.questions.length,
        opponent: quizSession.opponent,
        missedInVault: updated.missedIds.length,
      });
      setQuizSession(null);
    }
  };

  const overlayActive =
    trainingTab !== null || quizSession !== null || quizSummary !== null || profileOpen || resetOpen;
  const readiness = computeHonorRollReadiness(player, QUESTIONS);
  const accuracyPct = getAccuracyPercent(player.goals, player.attempts);
  const modeStatuses = getModeUnlockStatuses(player, QUESTIONS);

  if (!loggedIn) {
    return (
      <LoginScreen
        initialName={player.name}
        initialNum={player.num}
        onLogin={(name, num) => {
          setPlayer((prev) => ({ ...prev, name, num }));
          setLoggedIn(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#081018] text-slate-100">
      <BrawlBallArena
        playerName={player.name}
        playerNum={player.num}
        playerXp={player.xp}
        accuracyPct={accuracyPct}
        projectedHonorRoll={readiness.projectedScore}
        syllabus={syllabus}
        modeStatuses={modeStatuses}
        newlyUnlockedMode={newlyUnlockedMode}
        missedIds={player.missedIds}
        solvedIds={player.solvedIds}
        soundEnabled={player.sound}
        autostart={autostart}
        trainingOpen={overlayActive}
        exitToArenaSeq={exitToArenaSeq}
        onToggleSound={handleToggleSound}
        onSwitchPlayer={() => setLoggedIn(false)}
        onOpenTraining={(tab = 'syllabus') => setTrainingTab(tab)}
        onStartTierDrill={handleStartTierDrill}
        onDismissUnlockBanner={() => setNewlyUnlockedMode(null)}
        onAmcAttempt={handleAmcAttempt}
        onAmcStepCorrect={handleAmcStepCorrect}
        onAmcTwinSolved={handleAmcTwinSolved}
        onMatchGoalBonus={handleMatchGoalBonus}
      />

      {trainingTab !== null && !quizSession && !quizSummary && (
        <TrainingDrawer
          player={player}
          syllabus={syllabus}
          initialTab={trainingTab}
          onClose={handleExitToArena}
          onStartQuizMatch={startQuizDrill}
          onStartSyllabusUnit={startSyllabusUnitDrill}
          onOpenProfile={() => setProfileOpen(true)}
          onRequestReset={() => setResetOpen(true)}
        />
      )}

      {/* Standalone AMC 8 Drill / 25-Q Mock / Replay Summary */}
      {quizSummary && !quizSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B1218]/95 px-4 py-8"
          role="dialog"
          aria-modal="true"
          aria-label="AMC 8 Drill Summary"
        >
          <MatchSummaryView
            summary={quizSummary}
            onPlayAgain={(mode) => startQuizDrill(mode)}
            onOpenVault={() => {
              setQuizSummary(null);
              setTrainingTab('vault');
            }}
            onBackHome={handleExitToArena}
          />
        </div>
      )}

      {/* Standalone AMC 8 Drill / 25-Q Mock / VAR Replay View */}
      {quizSession && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-[#0B1218] px-4 py-6 sm:px-6"
          role="dialog"
          aria-modal="true"
          aria-label="AMC 8 Drill Arena"
        >
          <div className="mx-auto max-w-6xl">
            <MatchArenaView
              match={quizSession}
              playerName={player.name}
              soundEnabled={player.sound}
              onSelectOption={handleQuizSelect}
              onSubmitAnswer={handleQuizSubmit}
              onNextQuestion={handleQuizNext}
              onToggleSound={handleToggleSound}
              onStepCorrect={handleAmcStepCorrect}
              onTwinSolved={(isComeback) => {
                setPlayer((prev) => applyTwinDrillSuccess(prev, isComeback, QUESTIONS));
                playTone('goal', player.sound);
              }}
            />
          </div>
        </div>
      )}

      <ProfileModal
        open={profileOpen}
        initialName={player.name}
        initialNum={player.num}
        onClose={() => setProfileOpen(false)}
        onSave={(name, num) => setPlayer((prev) => ({ ...prev, name, num }))}
      />

      <ResetConfirmModal
        open={resetOpen}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          setPlayer(createDefaultState());
          setNewlyUnlockedMode(null);
          setResetOpen(false);
        }}
      />
    </div>
  );
}
