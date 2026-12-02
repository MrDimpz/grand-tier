import React from 'react';
import {
  computeTierDifficultyMetrics,
  DIFFICULTY_MODE_ORDER,
  DIFFICULTY_MODES,
  TIER_CONFIGS,
} from '../engine/difficultyEngine';
import { getTierSolvedCount, getTotalSolvedSegments } from '../engine/gameLogic';
import { DifficultyMode, GameState, TierNumber } from '../engine/types';
import { CakeWheel } from './CakeWheel';

interface TitleScreenProps {
  state: GameState;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onStartTier: (tier: TierNumber) => void;
  onContinue: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  state,
  onSelectDifficulty,
  onStartTier,
  onContinue,
}) => {
  const modeCfg = DIFFICULTY_MODES[state.difficultyMode];
  const totalSolved = getTotalSolvedSegments(state);
  const hasProgress = totalSolved > 0;

  return (
    <div className="relative w-full min-h-screen lg:h-screen lg:overflow-hidden bg-[#0B1310] flex flex-col">
      {/* Generated Heirloom Tabletop Backdrop with Measured Contrast Scrim */}
      <img
        src="/src/assets/images/tabletop_velvet_backdrop_1796227276440.jpg"
        alt="Dark pine baize tabletop framed in polished walnut with subtle brass compass markings"
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
      />
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 66% 50%, rgba(12, 20, 17, 0.25) 0%, rgba(10, 17, 14, 0.86) 72%)',
        }}
      />

      {/* Main Split Stage: Title Lockup & Difficulty Selector Left, Live Cake Centerpiece Right */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 items-center max-w-[1400px] w-full mx-auto px-4 sm:px-10 lg:px-14 py-5 sm:py-6 gap-6 lg:gap-8">
        {/* Left Column: Bespoke SVG Lockup + Difficulty Mode Switcher + Tier Ladder + CTA */}
        <div className="lg:col-span-6 flex flex-col justify-center max-w-xl">
          {/* Bespoke Inline SVG Title Lockup */}
          <div className="mb-4">
            <svg
              viewBox="0 0 460 104"
              className="w-full max-w-[380px] h-auto overflow-visible"
              aria-label="Grand Tier — XXL Radial Word Puzzle"
            >
              <g transform="translate(38, 52)">
                <circle r="32" fill="none" stroke="#C99A3B" strokeWidth="1.2" strokeOpacity="0.4" />
                <circle r="22" fill="none" stroke="#C99A3B" strokeWidth="1.4" strokeOpacity="0.7" />
                <circle r="12" fill="#E0A538" fillOpacity="0.18" stroke="#E8BC62" strokeWidth="1.6" />
                <line x1="0" y1="-34" x2="0" y2="-12" stroke="#E8BC62" strokeWidth="1.4" />
                <line x1="0" y1="12" x2="0" y2="34" stroke="#C99A3B" strokeWidth="1" strokeOpacity="0.55" />
                <line x1="-34" y1="0" x2="-12" y2="0" stroke="#C99A3B" strokeWidth="1" strokeOpacity="0.55" />
                <line x1="12" y1="0" x2="34" y2="0" stroke="#C99A3B" strokeWidth="1" strokeOpacity="0.55" />
                <polygon points="-4,-36 4,-36 0,-29" fill="#F0BE59" />
              </g>

              <text
                x="90"
                y="50"
                fill="#F6F2E9"
                fontSize="42"
                fontWeight="600"
                letterSpacing="-0.015em"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Grand Tier
              </text>
              <text
                x="92"
                y="76"
                fill="#C8B998"
                fontSize="13.5"
                fontWeight="500"
                letterSpacing="0.12em"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                XXL RADIAL WORD PUZZLE · {modeCfg.totalSegments} SEGMENTS
              </text>
            </svg>
          </div>

          <p className="text-[14.5px] leading-relaxed text-[#C2D0CA] mb-5 max-w-lg">
            Solve word clues to snap radial cake segments into concentric tiers. Choose your target
            outer tier size below to set both ring count and clue complexity.
          </p>

          {/* Difficulty Mode Selector: Easy (16), Medium (32), Hard (64) */}
          <div className="mb-4 sm:mb-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 text-xs text-[#9BB0A8] mb-2">
              <span className="font-medium text-[#E8BC62]">Difficulty Mode</span>
              <span className="text-[11px] sm:text-xs">{modeCfg.summary}</span>
            </div>
            <div
              role="radiogroup"
              aria-label="Difficulty mode"
              className="grid grid-cols-3 gap-1.5 sm:gap-2 p-1 rounded-xl bg-[#13201C]/90 border border-[#C99A3B]/25"
            >
              {DIFFICULTY_MODE_ORDER.map((modeId) => {
                const cfg = DIFFICULTY_MODES[modeId];
                const isSelected = state.difficultyMode === modeId;
                return (
                  <button
                    key={modeId}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onSelectDifficulty(modeId)}
                    className={`px-2.5 sm:px-3 py-2 sm:py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#E0A538] text-[#111916]'
                        : 'text-[#C8D5CF] hover:bg-[#1C2E28]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
                        {cfg.label}
                      </span>
                      <span
                        className={`font-mono-num text-xs font-semibold whitespace-nowrap ${
                          isSelected ? 'text-[#111916]' : 'text-[#F0BE59]'
                        }`}
                      >
                        {cfg.topSegments}
                      </span>
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 whitespace-nowrap ${
                        isSelected ? 'text-[#1E2A24] font-medium' : 'text-[#89A098]'
                      }`}
                    >
                      <span className="sm:hidden">{cfg.tierChain.length} tiers</span>
                      <span className="hidden sm:inline">
                        {cfg.tierChain.map((t) => TIER_CONFIGS[t].segmentCount).join(' · ')}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Mode Tier Scaling Ladder */}
          <div className="mb-6 space-y-1 border-t border-b border-[#C99A3B]/20 py-2.5">
            {modeCfg.tierChain.map((tierNum) => {
              const cfg = TIER_CONFIGS[tierNum];
              const metrics = computeTierDifficultyMetrics(tierNum);
              const solved = getTierSolvedCount(state.tiers[tierNum]);
              const isSelected = state.activeTier === tierNum;

              return (
                <button
                  key={tierNum}
                  type="button"
                  onClick={() => onStartTier(tierNum)}
                  className={`w-full px-3.5 py-2 rounded-lg flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1D2E28]/90 border border-[#C99A3B]/45'
                      : 'hover:bg-[#172520]/80 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono-num text-sm font-semibold text-[#F0BE59] w-7 shrink-0">
                      {cfg.segmentCount}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F4EFE6] truncate">
                        Tier {tierNum} · {cfg.name}
                      </div>
                      <div className="text-xs text-[#9BB0A8] truncate">
                        {cfg.wordProfile} · {cfg.clueProfile}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="hidden sm:inline font-mono-num text-xs text-[#8FA59D]">
                      Diff {metrics.estimatedDifficultyIndex}/100
                    </span>
                    <span
                      className={`font-mono-num text-xs font-medium w-12 text-right ${
                        solved === cfg.segmentCount
                          ? 'text-[#7CE0AD]'
                          : solved > 0
                            ? 'text-[#F0BE59]'
                            : 'text-[#7F958D]'
                      }`}
                    >
                      {solved}/{cfg.segmentCount}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Primary Start CTA */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={hasProgress ? onContinue : () => onStartTier(1)}
              className="w-full sm:w-auto px-6 py-3.5 rounded-lg bg-[#E0A538] hover:bg-[#EBB44A] active:scale-[0.99] text-[#111916] text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 text-center"
            >
              {hasProgress
                ? `Continue ${modeCfg.label} · Tier ${state.activeTier}`
                : `Start ${modeCfg.label} (Up to ${modeCfg.topSegments})`}
            </button>

            <button
              type="button"
              onClick={() => onStartTier(modeCfg.maxTier)}
              className="w-full sm:w-auto px-4 py-3 text-sm font-medium text-[#C5D2CC] hover:text-[#F4EFE6] bg-[#16241F]/80 sm:bg-transparent rounded-lg border border-[#C99A3B]/20 sm:border-transparent transition-colors cursor-pointer whitespace-nowrap shrink-0 text-center"
            >
              Jump to {modeCfg.topSegments}-Segment Ring
            </button>
          </div>
        </div>

        {/* Right Column: Live Ambient Concentric Cake Matching Chosen Difficulty Mode */}
        <div className="hidden lg:flex lg:col-span-6 items-center justify-center h-[560px]">
          <CakeWheel
            tiers={state.tiers}
            visibleTiers={modeCfg.tierChain}
            totalModeSegments={modeCfg.totalSegments}
            activeTier={state.activeTier}
            selectedSegmentIndex={0}
            loupeZoom={false}
            lastSolvedStamp={0}
            onSelectSegment={() => {}}
            onSelectTier={() => {}}
            onToggleLoupe={() => {}}
            interactive={false}
            ambientSpin={true}
          />
        </div>
      </main>

      {/* Single Flat Control-Hint Footer Line */}
      <footer className="relative z-10 px-6 py-3.5 text-center text-xs text-[#889E96] tracking-wide">
        Click Wedge or Tab Select · Type Letters · Enter Submit · Esc Pause
      </footer>
    </div>
  );
};
