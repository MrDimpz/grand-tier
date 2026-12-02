import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import { CakeWheel } from './components/CakeWheel';
import { PauseModal, TierCompleteModal } from './components/GameModals';
import { SolvingDeck } from './components/SolvingDeck';
import { TitleScreen } from './components/TitleScreen';
import {
  DIFFICULTY_MODES,
  getLetterCount,
  normalizeAnswer,
  TIER_CONFIGS,
} from './engine/difficultyEngine';
import {
  applyClueNoteHint,
  applyLetterRevealHint,
  changeDifficultyMode,
  clearSavedGameState,
  createInitialGameState,
  findNextUnsolvedIndex,
  findPrevUnsolvedIndex,
  getTierSolvedCount,
  getTotalSegmentCount,
  getTotalSolvedSegments,
  loadSavedGameState,
  reshuffleTier,
  revealCurrentSegment,
  saveGameState,
  submitSegmentAnswer,
  switchActiveTier,
} from './engine/gameLogic';
import { soundEngine } from './engine/soundEngine';
import { DifficultyMode, GameState, TierNumber } from './engine/types';

export default function App() {
  const [state, setState] = useState<GameState>(() => {
    const saved = loadSavedGameState();
    return saved ?? createInitialGameState();
  });

  const [guess, setGuess] = useState('');
  const [feedbackState, setFeedbackState] = useState<'idle' | 'wrong' | 'solved'>('idle');
  const [lastPointsEarned, setLastPointsEarned] = useState(0);
  const [lastSolvedStamp, setLastSolvedStamp] = useState(0);

  const feedbackTimerRef = useRef<number | null>(null);

  const activeTierProgress = state.tiers[state.activeTier];
  const activeSegment = activeTierProgress.segments[state.selectedSegmentIndex];
  const activeTotalLetters = getLetterCount(activeSegment.clue.answer);

  // Sync mute state & persist progress
  useEffect(() => {
    soundEngine.setMuted(state.muted);
    saveGameState(state);
  }, [state]);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const flashFeedback = useCallback((kind: 'wrong' | 'solved', durationMs: number) => {
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setFeedbackState(kind);
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackState('idle');
      feedbackTimerRef.current = null;
    }, durationMs);
  }, []);

  const handleSelectSegment = useCallback((index: number) => {
    soundEngine.playSelectTick();
    setGuess('');
    setFeedbackState('idle');
    setLastPointsEarned(0);
    setState((prev) => ({
      ...prev,
      selectedSegmentIndex: index,
    }));
  }, []);

  const handleStepSegment = useCallback((direction: 1 | -1) => {
    soundEngine.playSelectTick();
    setGuess('');
    setFeedbackState('idle');
    setLastPointsEarned(0);
    setState((prev) => {
      const segs = prev.tiers[prev.activeTier].segments;
      const hasUnsolved = segs.some((s) => s.status === 'unsolved');
      const nextIdx = hasUnsolved
        ? direction === 1
          ? findNextUnsolvedIndex(segs, prev.selectedSegmentIndex)
          : findPrevUnsolvedIndex(segs, prev.selectedSegmentIndex)
        : (prev.selectedSegmentIndex + direction + segs.length) % segs.length;

      return {
        ...prev,
        selectedSegmentIndex: nextIdx,
      };
    });
  }, []);

  const handleSelectDifficulty = useCallback((mode: DifficultyMode) => {
    soundEngine.playSelectTick();
    setGuess('');
    setFeedbackState('idle');
    setLastPointsEarned(0);
    setState((prev) => changeDifficultyMode(prev, mode, false));
  }, []);

  const handleStepUpDifficulty = useCallback((nextMode: DifficultyMode) => {
    soundEngine.playSelectTick();
    setGuess('');
    setFeedbackState('idle');
    setLastPointsEarned(0);
    setState((prev) => ({
      ...changeDifficultyMode(prev, nextMode, true),
      screen: 'PLAYING',
    }));
  }, []);

  const handleSelectTier = useCallback((tier: TierNumber) => {
    soundEngine.playSelectTick();
    setGuess('');
    setFeedbackState('idle');
    setLastPointsEarned(0);
    setState((prev) => switchActiveTier(prev, tier));
  }, []);

  const handleContinue = useCallback(() => {
    soundEngine.playSelectTick();
    setGuess('');
    setFeedbackState('idle');
    setState((prev) => ({
      ...prev,
      screen: 'PLAYING',
    }));
  }, []);

  const handleChangeGuess = useCallback((nextRaw: string) => {
    const clean = normalizeAnswer(nextRaw);
    soundEngine.playKeyTap();
    setGuess(clean);
    setFeedbackState('idle');
  }, []);

  const handleSubmitGuess = useCallback(() => {
    if (state.screen !== 'PLAYING') return;
    if (activeSegment.status !== 'unsolved') return;
    if (normalizeAnswer(guess).length < activeTotalLetters) return;

    const result = submitSegmentAnswer(state, guess);
    if (result.outcome === 'incorrect') {
      soundEngine.playWrongGuess();
      setState(result.nextState);
      flashFeedback('wrong', 650);
      return;
    }

    if (result.outcome === 'tier_complete' || result.outcome === 'grand_victory') {
      soundEngine.playTierComplete();
      setLastPointsEarned(result.pointsEarned);
      setLastSolvedStamp(Date.now());
      setGuess('');
      setFeedbackState('idle');
      setState(result.nextState);
      return;
    }

    if (result.outcome === 'correct') {
      soundEngine.playSegmentSolve(result.nextState.currentStreak);
      setLastPointsEarned(result.pointsEarned);
      setLastSolvedStamp(Date.now());
      setGuess('');
      setState(result.nextState);
      flashFeedback('solved', 1200);
    }
  }, [state, activeSegment.status, guess, activeTotalLetters, flashFeedback]);

  const handleUseClueNote = useCallback(() => {
    soundEngine.playHintChime();
    setState((prev) => applyClueNoteHint(prev));
  }, []);

  const handleUseLetterHint = useCallback(() => {
    soundEngine.playHintChime();
    setState((prev) => applyLetterRevealHint(prev));
  }, []);

  const handleRevealAnswer = useCallback(() => {
    soundEngine.playHintChime();
    setGuess('');
    setFeedbackState('idle');
    setLastPointsEarned(0);
    setState((prev) => {
      const res = revealCurrentSegment(prev);
      if (res.outcome === 'tier_complete' || res.outcome === 'grand_victory') {
        soundEngine.playTierComplete();
      }
      setLastSolvedStamp(Date.now());
      return res.nextState;
    });
  }, []);

  const handleToggleLoupe = useCallback(() => {
    soundEngine.playSelectTick();
    setState((prev) => ({ ...prev, loupeZoom: !prev.loupeZoom }));
  }, []);

  const handleToggleMute = useCallback(() => {
    setState((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleTogglePause = useCallback(() => {
    setState((prev) => ({
      ...prev,
      screen: prev.screen === 'PAUSED' ? 'PLAYING' : 'PAUSED',
    }));
  }, []);

  const handleReshuffleCurrentTier = useCallback(() => {
    soundEngine.playSelectTick();
    setGuess('');
    setFeedbackState('idle');
    setState((prev) => reshuffleTier(prev, prev.activeTier));
  }, []);

  const handleResetAll = useCallback(() => {
    clearSavedGameState();
    setGuess('');
    setFeedbackState('idle');
    setLastPointsEarned(0);
    setState((prev) => {
      const fresh = createInitialGameState(
        Math.floor(Date.now() % 100000),
        1,
        prev.difficultyMode
      );
      return { ...fresh, screen: 'PLAYING' };
    });
  }, []);

  const handleReturnToTitle = useCallback(() => {
    setState((prev) => ({ ...prev, screen: 'TITLE_MENU' }));
  }, []);

  // Global Keyboard Controls across Title Screen and Active Play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (state.screen === 'TITLE_MENU') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const hasProg = getTotalSolvedSegments(state) > 0;
          if (hasProg) {
            handleContinue();
          } else {
            handleSelectTier(1);
          }
        }
        return;
      }

      if (e.key === 'Escape') {
        if (state.screen === 'PLAYING' || state.screen === 'PAUSED') {
          e.preventDefault();
          handleTogglePause();
        }
        return;
      }

      if (state.screen !== 'PLAYING') return;

      const target = e.target as HTMLElement | null;
      const isTypingInInput =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Tab') {
        e.preventDefault();
        handleStepSegment(e.shiftKey ? -1 : 1);
        return;
      }

      // Let the native <input> handle text editing, Backspace, arrows, and form submit cleanly
      if (isTypingInInput) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepSegment(1);
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepSegment(-1);
        return;
      }

      if (activeSegment.status !== 'unsolved') {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleStepSegment(1);
        }
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        setGuess((g) => g.slice(0, -1));
        setFeedbackState('idle');
        soundEngine.playKeyTap();
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmitGuess();
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        setGuess((g) => {
          const clean = normalizeAnswer(g);
          if (clean.length >= activeTotalLetters) return clean;
          soundEngine.playKeyTap();
          setFeedbackState('idle');
          return clean + e.key.toUpperCase();
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    state,
    activeSegment.status,
    activeTotalLetters,
    handleContinue,
    handleSelectTier,
    handleStepSegment,
    handleSubmitGuess,
    handleTogglePause,
  ]);

  if (state.screen === 'TITLE_MENU') {
    return (
      <TitleScreen
        state={state}
        onSelectDifficulty={handleSelectDifficulty}
        onStartTier={handleSelectTier}
        onContinue={handleContinue}
      />
    );
  }

  const modeCfg = DIFFICULTY_MODES[state.difficultyMode];
  const totalSolved = getTotalSolvedSegments(state);
  const totalSegments = getTotalSegmentCount(state.difficultyMode);

  return (
    <div className="relative w-full min-h-screen lg:h-screen lg:overflow-hidden bg-[#0B1310] flex flex-col">
      {/* Subtle Tabletop Texture Layer */}
      <img
        src="/src/assets/images/tabletop_velvet_backdrop_1796227276440.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
      />
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 38% 52%, rgba(15, 27, 23, 0.25) 0%, rgba(9, 15, 13, 0.85) 80%)',
        }}
      />

      {/* World-Matched Perimeter HUD Bar */}
      <header className="sticky top-0 lg:relative z-20 h-12 sm:h-14 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 border-b border-[#C99A3B]/20 bg-[#0E1815]/95 shrink-0">
        {/* Left Cluster: Compact Game Mark + Tier Switcher */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={handleReturnToTitle}
            className="font-display text-base sm:text-lg font-semibold text-[#F6F2E9] hover:text-[#F0BE59] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Grand Tier
          </button>

          <nav
            aria-label="Puzzle tiers"
            className="flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-lg bg-[#15231E] border border-[#C99A3B]/20 overflow-x-auto"
          >
            {modeCfg.tierChain.map((t) => {
              const cfg = TIER_CONFIGS[t];
              const progress = state.tiers[t];
              const solved = getTierSolvedCount(progress);
              const isActive = t === state.activeTier;
              const isDone = progress.completed;

              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleSelectTier(t)}
                  title={`Tier ${t}: ${cfg.name} (${cfg.segmentCount} segments)`}
                  className={`px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-mono-num font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#E0A538] text-[#111916] font-semibold'
                      : isDone
                        ? 'text-[#7CE0AD] hover:bg-[#1E332B]'
                        : 'text-[#B5C6BF] hover:text-[#F4EFE6] hover:bg-[#1C2D27]'
                  }`}
                >
                  <span>{cfg.segmentCount}</span>
                  <span className="hidden xl:inline font-sans text-[11px] opacity-80">
                    {isDone ? '✓' : `${solved}/${cfg.segmentCount}`}
                  </span>
                </button>
              );
            })}
          </nav>

          <span className="hidden md:inline text-xs text-[#9AB0A8] whitespace-nowrap shrink-0">
            {modeCfg.label} · {modeCfg.topSegments}
          </span>
        </div>

        {/* Right Cluster: Tabular Metrics + Sound & Pause Controls */}
        <div className="flex items-center gap-2 sm:gap-5 shrink-0">
          <div className="hidden md:flex items-center gap-4 text-xs text-[#A5B8B1]">
            <div>
              <span className="text-[#7E948C] mr-1.5">Score</span>
              <span className="font-mono-num font-semibold text-[#F0BE59]">
                {state.totalScore.toLocaleString()}
              </span>
            </div>
            <span aria-hidden="true" className="text-[#3C554C]">
              ·
            </span>
            <div>
              <span className="text-[#7E948C] mr-1.5">Streak</span>
              <span className="font-mono-num font-semibold text-[#F4EFE6]">
                {state.currentStreak}
              </span>
            </div>
            <span aria-hidden="true" className="text-[#3C554C]">
              ·
            </span>
            <div>
              <span className="text-[#7E948C] mr-1.5">Cake</span>
              <span className="font-mono-num font-semibold text-[#7CE0AD]">
                {totalSolved}/{totalSegments}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={state.muted ? 'Unmute sound' : 'Mute sound'}
              title={state.muted ? 'Unmute sound' : 'Mute sound'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#172520] hover:bg-[#21352E] text-[#D3DFDA] border border-[#C99A3B]/20 flex items-center justify-center transition-colors cursor-pointer"
            >
              {state.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleTogglePause}
              aria-label="Pause and view difficulty scaling"
              title="Pause / Difficulty Scaling (Esc)"
              className="px-2.5 sm:px-3 h-8 sm:h-9 rounded-lg bg-[#172520] hover:bg-[#21352E] text-[#D3DFDA] border border-[#C99A3B]/20 flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Pause className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Play Stage: Unobstructed Radial Cake Board + Side Solving Deck */}
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row lg:min-h-0">
        {/* Radial Cake Playfield */}
        <section
          aria-label="Radial cake puzzle board"
          className="relative h-[240px] sm:h-[320px] lg:h-auto lg:flex-1 lg:min-h-0 flex items-center justify-center p-2 sm:p-6 overflow-hidden shrink-0 lg:shrink"
        >
          {/* Quiet Top-Left Active Tier Caption */}
          <div className="absolute top-2.5 left-3 sm:top-4 sm:left-5 pointer-events-none z-10">
            <div className="text-[11px] sm:text-xs text-[#9BB0A8]">
              {modeCfg.label} · Tier {state.activeTier}/{modeCfg.maxTier}
            </div>
            <div className="font-display text-base sm:text-xl font-semibold text-[#F6F2E9] leading-tight">
              {TIER_CONFIGS[state.activeTier].name}
            </div>
          </div>

          {/* Quiet Top-Right Mobile Tabular Readout */}
          <div className="md:hidden absolute top-2.5 right-3 pointer-events-none z-10 text-right">
            <div className="font-mono-num text-xs font-semibold text-[#F0BE59]">
              {state.totalScore.toLocaleString()} pts
            </div>
            <div className="font-mono-num text-[11px] text-[#7CE0AD]">
              {totalSolved}/{totalSegments} solved
            </div>
          </div>

          <CakeWheel
            tiers={state.tiers}
            visibleTiers={modeCfg.tierChain}
            totalModeSegments={modeCfg.totalSegments}
            activeTier={state.activeTier}
            selectedSegmentIndex={state.selectedSegmentIndex}
            loupeZoom={state.loupeZoom}
            lastSolvedStamp={lastSolvedStamp}
            onSelectSegment={handleSelectSegment}
            onSelectTier={handleSelectTier}
            onToggleLoupe={handleToggleLoupe}
            interactive={true}
          />
        </section>

        {/* Dedicated Side Solving Deck */}
        <SolvingDeck
          tierProgress={activeTierProgress}
          selectedIndex={state.selectedSegmentIndex}
          guess={guess}
          feedbackState={feedbackState}
          lastPointsEarned={lastPointsEarned}
          onChangeGuess={handleChangeGuess}
          onSubmitGuess={handleSubmitGuess}
          onPrevSegment={() => handleStepSegment(-1)}
          onNextSegment={() => handleStepSegment(1)}
          onSelectSegment={handleSelectSegment}
          onUseClueNote={handleUseClueNote}
          onUseLetterHint={handleUseLetterHint}
          onRevealAnswer={handleRevealAnswer}
        />
      </div>

      {/* Pause & Difficulty Scaling Modal */}
      {state.screen === 'PAUSED' && (
        <PauseModal
          state={state}
          onResume={handleTogglePause}
          onSelectDifficulty={handleSelectDifficulty}
          onReshuffleTier={handleReshuffleCurrentTier}
          onReturnToTitle={handleReturnToTitle}
          onResetAll={handleResetAll}
        />
      )}

      {/* Tier Complete / Grand Victory Summary Modal */}
      {(state.screen === 'TIER_COMPLETE' || state.screen === 'GRAND_VICTORY') && (
        <TierCompleteModal
          state={state}
          isGrandVictory={state.screen === 'GRAND_VICTORY'}
          onAdvanceTier={handleSelectTier}
          onStepUpDifficulty={handleStepUpDifficulty}
          onPlayAgain={handleResetAll}
          onReturnToTitle={handleReturnToTitle}
        />
      )}
    </div>
  );
}
