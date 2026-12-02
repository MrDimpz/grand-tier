import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  computeTierDifficultyMetrics,
  DIFFICULTY_MODE_ORDER,
  DIFFICULTY_MODES,
  TIER_CONFIGS,
} from '../engine/difficultyEngine';
import {
  getTierSolvedCount,
  getTotalSegmentCount,
  getTotalSolvedSegments,
} from '../engine/gameLogic';
import { DifficultyMode, GameState, TierNumber } from '../engine/types';

interface PauseModalProps {
  state: GameState;
  onResume: () => void;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onReshuffleTier: () => void;
  onReturnToTitle: () => void;
  onResetAll: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  state,
  onResume,
  onSelectDifficulty,
  onReshuffleTier,
  onReturnToTitle,
  onResetAll,
}) => {
  const modeCfg = DIFFICULTY_MODES[state.difficultyMode];
  const activeConfig = TIER_CONFIGS[state.activeTier];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#09100E]/82 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Puzzle Paused and Difficulty Scaling Overview"
    >
      <div className="w-full max-w-2xl rounded-xl bg-[#131F1B] border border-[#C99A3B]/30 p-4 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-4 sm:pb-5 border-b border-[#C99A3B]/15">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#F6F2E9]">
              Puzzle Paused
            </h2>
            <p className="text-xs sm:text-sm text-[#9FB3AB] mt-1">
              {modeCfg.label} Mode (Up to {modeCfg.topSegments}) · Tier {state.activeTier} ·{' '}
              {activeConfig.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onResume}
            aria-label="Close pause menu"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#1B2C26] hover:bg-[#253B33] text-[#D8E2DD] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Difficulty Mode Switcher */}
        <div className="py-4 border-b border-[#C99A3B]/15">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 mb-2.5">
            <h3 className="text-sm font-semibold text-[#E8BC62]">Difficulty Mode</h3>
            <span className="text-[11px] sm:text-xs text-[#8FA59D]">{modeCfg.summary}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {DIFFICULTY_MODE_ORDER.map((modeId) => {
              const cfg = DIFFICULTY_MODES[modeId];
              const isSelected = state.difficultyMode === modeId;
              return (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => onSelectDifficulty(modeId)}
                  className={`px-2.5 sm:px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between gap-1 cursor-pointer ${
                    isSelected
                      ? 'bg-[#E0A538] text-[#111916] font-semibold'
                      : 'bg-[#192822] text-[#C8D5CF] hover:bg-[#22362E] border border-[#C99A3B]/15'
                  }`}
                >
                  <span className="whitespace-nowrap">{cfg.label}</span>
                  <span className="font-mono-num whitespace-nowrap">{cfg.topSegments}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty Scaling Engine Matrix */}
        <div className="py-5 border-b border-[#C99A3B]/15">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-[#E8BC62]">
              Active Tier Scaling ({modeCfg.label})
            </h3>
            <span className="text-xs font-mono-num text-[#8FA59D]">
              Progress: {getTotalSolvedSegments(state)} /{' '}
              {getTotalSegmentCount(state.difficultyMode)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="text-[#8DA39B] border-b border-[#C99A3B]/15">
                  <th className="py-2 pr-3 font-medium">Tier</th>
                  <th className="py-2 px-3 font-medium">Segments</th>
                  <th className="py-2 px-3 font-medium">Clue Profile</th>
                  <th className="py-2 px-3 font-medium">Scale</th>
                  <th className="py-2 pl-3 font-medium text-right">Solved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C99A3B]/10">
                {modeCfg.tierChain.map((t) => {
                  const cfg = TIER_CONFIGS[t];
                  const m = computeTierDifficultyMetrics(t);
                  const solved = getTierSolvedCount(state.tiers[t]);
                  const active = t === state.activeTier;

                  return (
                    <tr
                      key={t}
                      className={active ? 'bg-[#1C2D27]/70 text-[#F4EFE6]' : 'text-[#BCCAC4]'}
                    >
                      <td className="py-2.5 pr-3 font-medium whitespace-nowrap">
                        {t}. {cfg.name}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-[#F0BE59]">
                        {cfg.segmentCount}
                      </td>
                      <td className="py-2.5 px-3">{cfg.clueProfile}</td>
                      <td className="py-2.5 px-3 font-mono-num">
                        {m.estimatedDifficultyIndex}/100
                      </td>
                      <td className="py-2.5 pl-3 font-mono-num text-right">
                        {solved}/{cfg.segmentCount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-4 sm:pt-5 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReshuffleTier}
              className="px-3.5 py-2.5 rounded-lg bg-[#1A2A24] hover:bg-[#243931] text-xs font-medium text-[#D5E1DC] border border-[#C99A3B]/20 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Shuffle Tier {state.activeTier}</span>
            </button>
            <button
              type="button"
              onClick={onReturnToTitle}
              className="px-3.5 py-2.5 rounded-lg bg-[#1A2A24] hover:bg-[#243931] text-xs font-medium text-[#D5E1DC] border border-[#C99A3B]/20 cursor-pointer whitespace-nowrap"
            >
              Title Screen
            </button>
            <button
              type="button"
              onClick={onResetAll}
              className="px-3.5 py-2.5 rounded-lg bg-transparent hover:bg-[#2E1B18] text-xs font-medium text-[#E58F82] border border-[#E05A47]/25 cursor-pointer whitespace-nowrap"
            >
              Reset All
            </button>
          </div>

          <button
            type="button"
            onClick={onResume}
            className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#E0A538] hover:bg-[#EBB44A] text-[#111916] text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            Resume
          </button>
        </div>
      </div>
    </div>
  );
};

interface TierCompleteModalProps {
  state: GameState;
  isGrandVictory: boolean;
  onAdvanceTier: (nextTier: TierNumber) => void;
  onStepUpDifficulty: (nextMode: DifficultyMode) => void;
  onPlayAgain: () => void;
  onReturnToTitle: () => void;
}

export const TierCompleteModal: React.FC<TierCompleteModalProps> = ({
  state,
  isGrandVictory,
  onAdvanceTier,
  onStepUpDifficulty,
  onPlayAgain,
  onReturnToTitle,
}) => {
  const modeCfg = DIFFICULTY_MODES[state.difficultyMode];
  const cfg = TIER_CONFIGS[state.activeTier];
  const progress = state.tiers[state.activeTier];
  const nextTier =
    state.activeTier < modeCfg.maxTier ? ((state.activeTier + 1) as TierNumber) : null;
  const nextCfg = nextTier ? TIER_CONFIGS[nextTier] : null;
  const nextMode: DifficultyMode | null =
    state.difficultyMode === 'easy'
      ? 'medium'
      : state.difficultyMode === 'medium'
        ? 'hard'
        : null;
  const nextModeCfg = nextMode ? DIFFICULTY_MODES[nextMode] : null;

  const accuracy =
    state.totalAttempts > 0
      ? Math.round((state.totalCorrect / state.totalAttempts) * 100)
      : 100;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#09100E]/85 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={
        isGrandVictory
          ? `${modeCfg.label} Mode Complete`
          : `Tier ${state.activeTier} Complete`
      }
    >
      <div className="w-full max-w-lg rounded-xl bg-[#131F1B] border border-[#C99A3B]/40 p-7 sm:p-8 shadow-2xl text-center">
        <div className="text-xs font-medium text-[#E8BC62] tracking-wider mb-2">
          {isGrandVictory
            ? `${modeCfg.label.toUpperCase()} MODE COMPLETE · ${modeCfg.totalSegments} SEGMENTS`
            : `TIER ${state.activeTier} RING LOCKED`}
        </div>
        <h2 className="font-display text-3xl font-semibold text-[#F6F2E9]">
          {isGrandVictory
            ? state.difficultyMode === 'hard'
              ? 'Grand XXL Masterpiece'
              : `${modeCfg.label} Cake Complete`
            : `${cfg.name} Complete`}
        </h2>
        <p className="text-sm text-[#A9BCB5] mt-2 leading-relaxed">
          {isGrandVictory
            ? `Every segment across all ${modeCfg.tierChain.length} concentric tiers (up to the ${modeCfg.topSegments}-segment ring) is locked cleanly in place.`
            : `All ${cfg.segmentCount} segments of the ${cfg.name} tier have been integrated into the cake wheel.`}
        </p>

        {/* Quantitative Breakdown */}
        <div className="grid grid-cols-3 gap-3 my-6 py-4 border-t border-b border-[#C99A3B]/20">
          <div>
            <div className="text-xs text-[#8DA39B]">Pure Solves</div>
            <div className="font-mono-num text-xl font-semibold text-[#7CE0AD] mt-1">
              {progress.pureSolves}/{cfg.segmentCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#8DA39B]">Total Score</div>
            <div className="font-mono-num text-xl font-semibold text-[#F0BE59] mt-1">
              {state.totalScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#8DA39B]">Accuracy</div>
            <div className="font-mono-num text-xl font-semibold text-[#F4EFE6] mt-1">
              {accuracy}%
            </div>
          </div>
        </div>

        {/* Next Tier or Next Difficulty Preview */}
        {!isGrandVictory && nextCfg && (
          <div className="mb-6 px-4 py-3 rounded-lg bg-[#192822] border border-[#C99A3B]/20 text-left">
            <div className="text-xs font-semibold text-[#E8BC62]">
              Next Up: Tier {nextCfg.tier} · {nextCfg.name} ({nextCfg.segmentCount} Segments)
            </div>
            <div className="text-xs text-[#A5B8B1] mt-1">{nextCfg.subtitle}</div>
          </div>
        )}

        {isGrandVictory && nextModeCfg && (
          <div className="mb-6 px-4 py-3 rounded-lg bg-[#192822] border border-[#C99A3B]/20 text-left">
            <div className="text-xs font-semibold text-[#E8BC62]">
              Ready for More? {nextModeCfg.label} Mode ({nextModeCfg.topSegments} Segments)
            </div>
            <div className="text-xs text-[#A5B8B1] mt-1">{nextModeCfg.summary}</div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {!isGrandVictory && nextTier && nextCfg ? (
            <button
              type="button"
              onClick={() => onAdvanceTier(nextTier)}
              className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#E0A538] hover:bg-[#EBB44A] text-[#111916] text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Advance to Tier {nextTier} ({nextCfg.segmentCount} Segments)
            </button>
          ) : nextMode && nextModeCfg ? (
            <button
              type="button"
              onClick={() => onStepUpDifficulty(nextMode)}
              className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#E0A538] hover:bg-[#EBB44A] text-[#111916] text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Step Up to {nextModeCfg.label} ({nextModeCfg.topSegments})
            </button>
          ) : (
            <button
              type="button"
              onClick={onPlayAgain}
              className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#E0A538] hover:bg-[#EBB44A] text-[#111916] text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Play Again
            </button>
          )}
          <button
            type="button"
            onClick={onReturnToTitle}
            className="w-full sm:w-auto px-5 py-3 rounded-lg bg-[#1B2C26] hover:bg-[#253B33] text-[#D8E2DD] text-sm font-medium border border-[#C99A3B]/20 cursor-pointer whitespace-nowrap"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
