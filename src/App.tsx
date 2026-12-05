import { useCallback, useEffect, useState } from 'react';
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
import { TrainingDrawer, TrainingDrawerTab } from './components/TrainingDrawer';
import { MatchArenaView } from './components/MatchArenaView';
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
  const [profileOpen, setProfileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [newlyUnlockedMode, setNewlyUnlockedMode] = useState<BrawlGameMode | null>(null);
  const [autostart] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  });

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
        singleQuestionId
      );
      if (questions.length === 0) return;
      const opponent = OPPONENTS[Math.floor(Math.random() * OPPONENTS.length)];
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
    [player.missedIds]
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
        5
      );
      if (questions.length === 0) return;
      const opponent = OPPONENTS[Math.floor(Math.random() * OPPONENTS.length)];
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
    [player.solvedIds, player.missedIds]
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
      setQuizSession(null);
    }
  };

  const overlayActive = trainingTab !== null || quizSession !== null || profileOpen || resetOpen;
  const readiness = computeHonorRollReadiness(player, QUESTIONS);
  const accuracyPct = getAccuracyPercent(player.goals, player.attempts);
  const modeStatuses = getModeUnlockStatuses(player, QUESTIONS);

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
        onToggleSound={handleToggleSound}
        onOpenTraining={(tab = 'syllabus') => setTrainingTab(tab)}
        onStartTierDrill={handleStartTierDrill}
        onDismissUnlockBanner={() => setNewlyUnlockedMode(null)}
        onAmcAttempt={handleAmcAttempt}
        onAmcStepCorrect={handleAmcStepCorrect}
        onAmcTwinSolved={handleAmcTwinSolved}
        onMatchGoalBonus={handleMatchGoalBonus}
      />

      {trainingTab !== null && !quizSession && (
        <TrainingDrawer
          player={player}
          syllabus={syllabus}
          modeStatuses={modeStatuses}
          initialTab={trainingTab}
          onClose={() => setTrainingTab(null)}
          onStartQuizMatch={startQuizDrill}
          onStartSyllabusUnit={startSyllabusUnitDrill}
          onOpenProfile={() => setProfileOpen(true)}
          onRequestReset={() => setResetOpen(true)}
        />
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
              onExitMatch={() => setQuizSession(null)}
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
