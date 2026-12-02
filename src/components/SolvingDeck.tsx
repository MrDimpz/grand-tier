import React, { useMemo, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Delete,
  Eye,
  HelpCircle,
  Lightbulb,
  Check,
} from 'lucide-react';
import {
  getAnswerEnumeration,
  getLetterCount,
  normalizeAnswer,
  TIER_CONFIGS,
} from '../engine/difficultyEngine';
import { PuzzleSegment, TierNumber, TierProgress } from '../engine/types';

interface SolvingDeckProps {
  tierProgress: TierProgress;
  selectedIndex: number;
  guess: string;
  feedbackState: 'idle' | 'wrong' | 'solved';
  lastPointsEarned: number;
  onChangeGuess: (next: string) => void;
  onSubmitGuess: () => void;
  onPrevSegment: () => void;
  onNextSegment: () => void;
  onSelectSegment: (index: number) => void;
  onUseClueNote: () => void;
  onUseLetterHint: () => void;
  onRevealAnswer: () => void;
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export const SolvingDeck: React.FC<SolvingDeckProps> = ({
  tierProgress,
  selectedIndex,
  guess,
  feedbackState,
  lastPointsEarned,
  onChangeGuess,
  onSubmitGuess,
  onPrevSegment,
  onNextSegment,
  onSelectSegment,
  onUseClueNote,
  onUseLetterHint,
  onRevealAnswer,
}) => {
  const tierConfig = TIER_CONFIGS[tierProgress.tier as TierNumber];
  const segment: PuzzleSegment = tierProgress.segments[selectedIndex];
  const answer = segment.clue.answer;
  const totalLetters = getLetterCount(answer);
  const enumeration = getAnswerEnumeration(answer);
  const isLocked = segment.status !== 'unsolved';

  // Split answer into word structures with global alpha indices
  const wordGroups = useMemo(() => {
    const words = answer.trim().split(/\s+/);
    let cursor = 0;
    return words.map((word) => {
      const letters = word
        .replace(/[^A-Z]/gi, '')
        .toUpperCase()
        .split('')
        .map((char) => {
          const idx = cursor;
          cursor += 1;
          return { char, idx };
        });
      return letters;
    });
  }, [answer]);

  const cleanGuess = normalizeAnswer(guess).slice(0, totalLetters);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  // Formats typed letters with natural spaces ONLY between already-typed words (never trailing)
  // so mobile Backspace works effortlessly without getting stuck on auto-inserted spaces.
  const formattedMobileValue = useMemo(() => {
    if (!cleanGuess) return '';
    const parts: string[] = [];
    let cursor = 0;
    for (const group of wordGroups) {
      if (cursor >= cleanGuess.length) break;
      parts.push(cleanGuess.slice(cursor, cursor + group.length));
      cursor += group.length;
    }
    return parts.join(' ');
  }, [cleanGuess, wordGroups]);

  // Build sector summaries for quick jumping on 16, 32, and 64 segment tiers
  const sectors = useMemo(() => {
    const count = tierConfig.sectorCount;
    if (count <= 1) return [];
    const perSector = tierConfig.segmentCount / count;
    return Array.from({ length: count }, (_, sIdx) => {
      const start = sIdx * perSector;
      const end = start + perSector;
      const slice = tierProgress.segments.slice(start, end);
      const solved = slice.filter((s) => s.status !== 'unsolved').length;
      const isCurrent = selectedIndex >= start && selectedIndex < end;
      return {
        label: ROMAN[sIdx] ?? `${sIdx + 1}`,
        start,
        end,
        solved,
        total: perSector,
        isCurrent,
      };
    });
  }, [tierConfig, tierProgress.segments, selectedIndex]);

  const handleKeyPress = (letter: string) => {
    if (isLocked) return;
    if (cleanGuess.length >= totalLetters) return;
    onChangeGuess(cleanGuess + letter);
  };

  const handleBackspace = () => {
    if (isLocked) return;
    if (cleanGuess.length === 0) return;
    onChangeGuess(cleanGuess.slice(0, -1));
  };

  const handleFocusMobileInput = () => {
    if (isLocked) return;
    mobileInputRef.current?.focus();
  };

  // Determine slot size adaptively for long multi-word Tier 4/5 answers on mobile and desktop
  const maxWordLen = Math.max(...wordGroups.map((w) => w.length));
  const ultraCompactSlots = maxWordLen >= 11;
  const compactSlots = maxWordLen >= 8 || totalLetters >= 11;

  const slotSizeClass = ultraCompactSlots
    ? 'w-[22px] h-8 text-xs sm:w-7 sm:h-9 sm:text-sm'
    : compactSlots
      ? 'w-7 h-9 text-xs sm:w-8 sm:h-10 sm:text-sm'
      : 'w-8 h-10 text-sm sm:w-9 sm:h-11 sm:text-base';

  return (
    <aside className="w-full lg:w-[430px] xl:w-[460px] shrink-0 h-auto lg:h-full flex flex-col bg-[#121D1A]/95 border-t lg:border-t-0 lg:border-l border-[#C99A3B]/20 px-3.5 py-3.5 sm:px-5 sm:py-5 lg:overflow-y-auto">
      {/* Segment Navigation Row */}
      <div className="order-1 flex items-center justify-between gap-2 sm:gap-3 pb-3 sm:pb-4 border-b border-[#C99A3B]/15">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-[#A3B6AE] font-medium truncate">
            <span>Tier {tierProgress.tier}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{tierConfig.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-[#E6BC64] shrink-0">
              #{selectedIndex + 1}/{tierConfig.segmentCount}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 text-[11px] sm:text-xs text-[#7E948C] truncate">
            <span className="truncate">{segment.clue.style}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num shrink-0">
              Diff {segment.clue.complexity.toFixed(1)}/5
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onPrevSegment}
            aria-label="Previous segment"
            title="Previous segment (Left Arrow)"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-[#1A2924] hover:bg-[#243831] text-[#D8E2DD] border border-[#C99A3B]/20 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onNextSegment}
            aria-label="Next segment"
            title="Next segment (Right Arrow or Tab)"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-[#1A2924] hover:bg-[#243831] text-[#D8E2DD] border border-[#C99A3B]/20 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sector Jumper for 16, 32, and 64 Segment Tiers (below answer entry on mobile, above clue on desktop) */}
      {sectors.length > 0 && (
        <div className="order-3 lg:order-2 pt-3.5 pb-1 lg:py-3 border-t lg:border-t-0 lg:border-b border-[#C99A3B]/15">
          <div className="flex items-center justify-between text-xs text-[#8BA199] mb-2">
            <span>Wheel Sectors</span>
            <span className="font-mono-num">
              {tierConfig.segmentCount / sectors.length} wedges each
            </span>
          </div>
          <div
            className={`grid gap-1.5 ${
              sectors.length === 8 ? 'grid-cols-4' : 'grid-cols-4'
            }`}
          >
            {sectors.map((sec) => {
              const allDone = sec.solved === sec.total;
              return (
                <button
                  key={sec.label}
                  type="button"
                  onClick={() => {
                    const firstUnsolvedInSector = tierProgress.segments
                      .slice(sec.start, sec.end)
                      .findIndex((s) => s.status === 'unsolved');
                    onSelectSegment(
                      firstUnsolvedInSector >= 0
                        ? sec.start + firstUnsolvedInSector
                        : sec.start
                    );
                  }}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                    sec.isCurrent
                      ? 'bg-[#E0A538]/20 text-[#F7D07A] border border-[#E0A538]/60'
                      : allDone
                        ? 'bg-[#1D352B] text-[#7FE0AE] border border-[#2F9E66]/35'
                        : 'bg-[#172520] text-[#A8BBB3] hover:text-[#F4EFE6] border border-transparent hover:border-[#C99A3B]/25'
                  }`}
                >
                  <span className="font-semibold">{sec.label}</span>
                  <span className="font-mono-num text-[11px] opacity-85">
                    {sec.solved}/{sec.total}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Word Clue & Answer Entry */}
      <div className="order-2 lg:order-3 py-3.5 sm:py-5 flex-1 flex flex-col justify-between gap-3.5 sm:gap-5">
        <div>
          <div className="flex items-baseline justify-between gap-3 mb-1.5 sm:mb-2.5">
            <span className="text-xs font-medium text-[#C89B3C]">Active Clue</span>
            <span className="text-xs font-mono-num text-[#9FB3AB]">{enumeration}</span>
          </div>

          <p className="font-display text-[17px] sm:text-[21px] leading-[1.35] text-[#F6F2E9] font-medium">
            {segment.clue.clue}
          </p>

          {/* Stage 1 Hint Note (when unlocked or segment solved) */}
          {(segment.stage1HintUsed || isLocked) && (
            <div className="mt-2.5 sm:mt-3.5 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-lg bg-[#1A2924] border border-[#C99A3B]/25 text-xs text-[#E4CFA0] leading-relaxed">
              <span className="font-semibold text-[#F0BE59]">Wordplay Note: </span>
              {segment.clue.hintNote}
            </div>
          )}

          {/* Interactive Letter Slots (tap on mobile to open device keyboard) */}
          <div
            onClick={handleFocusMobileInput}
            className={`mt-3.5 sm:mt-5 flex flex-wrap items-center justify-center lg:justify-start gap-x-3 sm:gap-x-4 gap-y-2 ${
              !isLocked ? 'cursor-text' : ''
            } ${feedbackState === 'wrong' ? 'animate-shake' : ''}`}
            aria-label="Answer letter slots"
          >
            {wordGroups.map((letters, wIdx) => (
              <div
                key={wIdx}
                className={`flex items-center ${ultraCompactSlots ? 'gap-1' : 'gap-1 sm:gap-1.5'}`}
              >
                {letters.map(({ char, idx }) => {
                  const isHinted = segment.revealedIndices.includes(idx);
                  const typedChar = cleanGuess[idx] ?? '';
                  const isActiveCursor = !isLocked && idx === cleanGuess.length;

                  const displayChar = isLocked
                    ? char
                    : typedChar
                      ? typedChar
                      : isHinted
                        ? char
                        : '';

                  const isShowingGhostHint = !isLocked && !typedChar && isHinted;

                  return (
                    <div
                      key={idx}
                      className={`${slotSizeClass} rounded-md flex items-center justify-center font-mono-num font-semibold border transition-colors ${
                        isLocked
                          ? segment.status === 'solved'
                            ? 'bg-[#F4EFE6] text-[#13201B] border-[#C99A3B]'
                            : 'bg-[#C4BCAD] text-[#1D1B17] border-[#968A75]'
                          : feedbackState === 'wrong'
                            ? 'bg-[#311A18] text-[#FFD3CC] border-[#E05A47]'
                            : isActiveCursor
                              ? 'bg-[#22342D] text-[#F4EFE6] border-[#F0BE59]'
                              : typedChar
                                ? 'bg-[#1D2E28] text-[#F4EFE6] border-[#668579]'
                                : isShowingGhostHint
                                  ? 'bg-[#252417] text-[#E8BC62] border-[#C99A3B]/55'
                                  : 'bg-[#15221E] text-[#8DA39B] border-[#2C423A]'
                      }`}
                    >
                      {displayChar}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Explicit Non-Hue-Only Status Message */}
          <div className="mt-3 min-h-[22px] flex items-center justify-center lg:justify-between text-center lg:text-left text-xs">
            {isLocked ? (
              <span className="flex items-center gap-1.5 text-[#7CE0AD] font-medium">
                <Check className="w-3.5 h-3.5" />
                {segment.status === 'solved'
                  ? `Segment integrated · +${segment.pointsAwarded} pts`
                  : 'Segment revealed and integrated'}
              </span>
            ) : feedbackState === 'wrong' ? (
              <span className="text-[#F28475] font-medium">
                Not a match — check letter count {enumeration} and try again
              </span>
            ) : lastPointsEarned > 0 && feedbackState === 'solved' ? (
              <span className="text-[#7CE0AD] font-medium">
                Segment locked in · +{lastPointsEarned} pts
              </span>
            ) : (
              <span className="text-[#7F958D]">
                <span className="lg:hidden">Tap answer box below to type · Go to integrate</span>
                <span className="hidden lg:inline">
                  Type directly or tap keys below · Enter to integrate
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Native Device Keyboard Form (Mobile / Tablet < lg) + Progressive Hints + Desktop Keyboard */}
        <div className="space-y-2.5 sm:space-y-3.5">
          {/* Mobile Native Input optimized for iOS/Android device keyboards (16px prevents iOS zoom) */}
          {!isLocked && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmitGuess();
              }}
              className="lg:hidden space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={mobileInputRef}
                  type="text"
                  inputMode="text"
                  enterKeyHint="done"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  aria-label="Type your answer"
                  placeholder={`Type ${totalLetters} letters…`}
                  value={formattedMobileValue}
                  onChange={(e) => {
                    const nextClean = normalizeAnswer(e.target.value).slice(0, totalLetters);
                    onChangeGuess(nextClean);
                  }}
                  className="flex-1 min-w-0 h-11 px-3.5 rounded-lg bg-[#162520] text-[#F6F2E9] placeholder-[#6E867E] text-base text-center font-mono-num tracking-wider uppercase border border-[#C99A3B]/35 focus:outline-none focus:border-[#F0BE59]"
                />
                {cleanGuess.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onChangeGuess('');
                      mobileInputRef.current?.focus();
                    }}
                    aria-label="Clear typed letters"
                    className="px-3 h-11 rounded-lg bg-[#1A2924] active:scale-95 text-[#B8C7C1] text-xs font-medium border border-[#2F473F] shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={cleanGuess.length < totalLetters}
                className="w-full h-11 rounded-lg bg-[#E0A538] hover:bg-[#EBB44A] active:scale-[0.99] text-[#111916] text-sm font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                Integrate Segment
              </button>
            </form>
          )}
          {/* 3-Step Progressive Hint Row */}
          {!isLocked ? (
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={onUseClueNote}
                disabled={segment.stage1HintUsed}
                className="px-2 sm:px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 sm:gap-1.5 border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed bg-[#182722] hover:bg-[#22362F] text-[#E6D3A7] border-[#C99A3B]/25"
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Clue Note</span>
              </button>

              <button
                type="button"
                onClick={onUseLetterHint}
                disabled={segment.revealedIndices.length >= totalLetters}
                className="px-2 sm:px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 sm:gap-1.5 border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed bg-[#182722] hover:bg-[#22362F] text-[#E6D3A7] border-[#C99A3B]/25"
              >
                <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                <span>
                  <span className="hidden sm:inline">Reveal </span>Letter
                </span>
              </button>

              <button
                type="button"
                onClick={onRevealAnswer}
                className="px-2 sm:px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 sm:gap-1.5 border transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-[#182722] hover:bg-[#2D251C] text-[#D2B9A0] border-[#C99A3B]/20"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>Show Word</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onNextSegment}
              className="w-full py-2.5 sm:py-3 px-4 rounded-lg bg-[#E0A538] hover:bg-[#EBB44A] text-[#111A17] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Next Unsolved Segment
            </button>
          )}

          {/* Tactile On-Screen Keyboard (Desktop only — mobile uses native device keyboard) */}
          <div className="hidden lg:block space-y-1.5 pt-0.5">
            {KEYBOARD_ROWS.map((row, rowIdx) => (
              <div key={rowIdx} className="flex items-center justify-center gap-1">
                {row.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    disabled={isLocked}
                    onClick={() => handleKeyPress(letter)}
                    className="flex-1 min-w-0 h-10 rounded-md bg-[#1B2C26] hover:bg-[#263D35] active:scale-95 text-[#F4EFE6] text-xs font-semibold border border-[#304940] transition-transform cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {letter}
                  </button>
                ))}
                {rowIdx === 2 && (
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={handleBackspace}
                    aria-label="Backspace"
                    className="px-3 h-10 rounded-md bg-[#23322D] hover:bg-[#2F433C] active:scale-95 text-[#D5E0DB] border border-[#3A544B] flex items-center justify-center transition-transform cursor-pointer disabled:opacity-40 shrink-0"
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}

            {/* Primary Submit Action (Desktop) */}
            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                disabled={isLocked || cleanGuess.length === 0}
                onClick={() => onChangeGuess('')}
                className="px-4 h-11 rounded-lg bg-[#1A2924] hover:bg-[#243831] text-[#B8C7C1] text-xs font-medium border border-[#2F473F] transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={isLocked || cleanGuess.length < totalLetters}
                onClick={onSubmitGuess}
                className="flex-1 h-11 rounded-lg bg-[#E0A538] hover:bg-[#EBB44A] active:scale-[0.99] text-[#111916] text-sm font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                Integrate Segment
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
