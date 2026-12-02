import React, { useEffect, useRef, useState } from 'react';
import { TIER_CONFIGS } from '../engine/difficultyEngine';
import { TierNumber, TierProgress } from '../engine/types';

interface CakeWheelProps {
  tiers: Record<TierNumber, TierProgress>;
  visibleTiers: TierNumber[];
  totalModeSegments: number;
  activeTier: TierNumber;
  selectedSegmentIndex: number;
  loupeZoom: boolean;
  lastSolvedStamp: number;
  onSelectSegment: (index: number) => void;
  onSelectTier: (tier: TierNumber) => void;
  onToggleLoupe: () => void;
  interactive?: boolean;
  ambientSpin?: boolean;
}

const CX = 400;
const CY = 400;

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function buildAnnularWedgePath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number,
  gapPx: number
): string {
  // Subtle angular gap proportional to radius so seams look crisp at both 4 and 64 slices
  const innerGapDeg = (gapPx / Math.max(innerR, 1)) * (180 / Math.PI) * 0.5;
  const outerGapDeg = (gapPx / Math.max(outerR, 1)) * (180 / Math.PI) * 0.5;

  const sOut = startDeg + outerGapDeg;
  const eOut = endDeg - outerGapDeg;
  const sIn = startDeg + innerGapDeg;
  const eIn = endDeg - innerGapDeg;

  const p1 = polarToCartesian(cx, cy, outerR, sOut);
  const p2 = polarToCartesian(cx, cy, outerR, eOut);
  const p3 = polarToCartesian(cx, cy, innerR, eIn);
  const p4 = polarToCartesian(cx, cy, innerR, sIn);

  const largeArc = eOut - sOut > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export const CakeWheel: React.FC<CakeWheelProps> = ({
  tiers,
  visibleTiers,
  totalModeSegments,
  activeTier,
  selectedSegmentIndex,
  loupeZoom,
  lastSolvedStamp,
  onSelectSegment,
  onSelectTier,
  onToggleLoupe,
  interactive = true,
  ambientSpin = false,
}) => {
  const activeConfig = TIER_CONFIGS[activeTier];
  const activeProgress = tiers[activeTier];
  const segmentAngle = 360 / activeConfig.segmentCount;
  const maxVisibleTier = visibleTiers[visibleTiers.length - 1] ?? 5;
  const outerPlinthR = TIER_CONFIGS[maxVisibleTier].ringOuterRadius + 12;

  // Shortest-path continuous rotation so crossing 64 -> 1 rotates smoothly without unwinding
  const [rotationDeg, setRotationDeg] = useState(0);
  const prevRotationRef = useRef(0);

  useEffect(() => {
    if (ambientSpin) return;
    const targetMidDeg = (selectedSegmentIndex + 0.5) * segmentAngle;
    const desired = -targetMidDeg;
    const prev = prevRotationRef.current;
    let delta = ((desired - prev + 540) % 360) - 180;
    if (delta < -180) delta += 360;
    const next = prev + delta;
    prevRotationRef.current = next;
    setRotationDeg(next);
  }, [selectedSegmentIndex, segmentAngle, activeTier, ambientSpin]);

  // Burst effect when a segment snaps into place
  const [showBurst, setShowBurst] = useState(false);
  useEffect(() => {
    if (!lastSolvedStamp) return;
    setShowBurst(true);
    const id = window.setTimeout(() => setShowBurst(false), 560);
    return () => window.clearTimeout(id);
  }, [lastSolvedStamp]);

  // Camera zoom framing:
  // - On Tier 1-3, gently zoom to frame the active ring
  // - On Tier 4-5, Loupe mode magnifies the 12 o'clock upper arc so every wedge is wide & readable
  let cameraScale = activeConfig.defaultZoom;
  let cameraTranslateY = 0;

  if (ambientSpin) {
    cameraScale = maxVisibleTier === 3 ? 1.42 : maxVisibleTier === 4 ? 1.16 : 0.96;
    cameraTranslateY = 0;
  } else if (loupeZoom && activeTier >= 4) {
    cameraScale = activeTier === 5 ? 2.15 : 1.75;
    // Push wheel downward so the 12 o'clock top arc sits comfortably in the center of the stage
    cameraTranslateY = activeTier === 5 ? 275 : 210;
  } else if (loupeZoom && activeTier === 3) {
    cameraScale = 1.65;
    cameraTranslateY = 145;
  }

  const pointerTipY = CY - activeConfig.ringOuterRadius - 12;

  return (
    <div className="relative flex items-center justify-center w-full h-full select-none overflow-hidden">
      {/* Main Concentric Cake SVG */}
      <svg
        viewBox="0 0 800 800"
        className="w-full h-full max-w-[720px] max-h-[720px] overflow-visible"
        role="img"
        aria-label={`Concentric ${visibleTiers.length}-tier cake word puzzle. Currently playing Tier ${activeTier}: ${activeConfig.name} with ${activeConfig.segmentCount} segments.`}
      >
        <defs>
          <radialGradient id="cakeCenterHub" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#263B34" />
            <stop offset="100%" stopColor="#121D1A" />
          </radialGradient>
          <linearGradient id="brassRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F0C76E" />
            <stop offset="50%" stopColor="#B88732" />
            <stop offset="100%" stopColor="#E6B85C" />
          </linearGradient>
          <filter id="softGoldGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Camera Transform Group (compositor-friendly transform transition) */}
        <g
          style={{
            transform: `translate3d(0px, ${cameraTranslateY}px, 0px) scale(${cameraScale})`,
            transformOrigin: `${CX}px ${CY}px`,
            transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Decorative outer brass plinth rings */}
          <circle
            cx={CX}
            cy={CY}
            r={outerPlinthR}
            fill="#0D1613"
            fillOpacity={0.78}
            stroke="#C99A3B"
            strokeOpacity={0.35}
            strokeWidth={1.5}
          />
          <circle
            cx={CX}
            cy={CY}
            r={outerPlinthR - 7}
            fill="none"
            stroke="#C99A3B"
            strokeOpacity={0.14}
            strokeWidth={1}
            strokeDasharray="3 6"
          />

          {/* Rotating Cake Assembly */}
          <g
            style={{
              transform: `rotate(${rotationDeg}deg)`,
              transformOrigin: `${CX}px ${CY}px`,
              transition: ambientSpin
                ? 'none'
                : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className={ambientSpin ? 'animate-[spin_90s_linear_infinite]' : ''}
          >
            {visibleTiers.map((tierNum) => {
              const cfg = TIER_CONFIGS[tierNum];
              const progress = tiers[tierNum];
              const isActiveRing = tierNum === activeTier && interactive;
              const isInnerRing = tierNum < activeTier;
              const sliceDeg = 360 / cfg.segmentCount;
              const gapPx = cfg.segmentCount >= 64 ? 1.4 : cfg.segmentCount >= 32 ? 2.0 : 3.2;

              return (
                <g key={tierNum} opacity={interactive ? (isActiveRing ? 1 : isInnerRing ? 0.92 : 0.34) : 0.92}>
                  {/* Subtle ring divider groove */}
                  <circle
                    cx={CX}
                    cy={CY}
                    r={cfg.ringInnerRadius - 2.5}
                    fill="none"
                    stroke="#C99A3B"
                    strokeOpacity={isActiveRing ? 0.45 : 0.16}
                    strokeWidth={isActiveRing ? 1.2 : 0.75}
                  />

                  {progress.segments.map((seg) => {
                    const startDeg = seg.index * sliceDeg;
                    const endDeg = (seg.index + 1) * sliceDeg;
                    const midDeg = startDeg + sliceDeg * 0.5;
                    const isSelected = isActiveRing && seg.index === selectedSegmentIndex;
                    const isSolved = seg.status === 'solved';
                    const isRevealed = seg.status === 'revealed';

                    // Unsolved wedges on active tier sit slightly offset outward (+5px)
                    // and snap flush into the cake ring the moment they are solved!
                    const radialPop = isActiveRing && !isSolved && !isRevealed ? (isSelected ? 7 : 3) : 0;
                    const innerR = cfg.ringInnerRadius + radialPop;
                    const outerR = cfg.ringOuterRadius + radialPop;

                    const pathD = buildAnnularWedgePath(
                      CX,
                      CY,
                      innerR,
                      outerR,
                      startDeg,
                      endDeg,
                      gapPx
                    );

                    // Palette per wedge state
                    let fill = '#182722';
                    let stroke = '#344F46';
                    let strokeWidth = cfg.segmentCount >= 64 ? 0.85 : 1.15;

                    if (isSolved) {
                      fill = isActiveRing ? '#F4EFE6' : '#E3DCCE';
                      stroke = '#C89B3C';
                    } else if (isRevealed) {
                      fill = '#BFB7A8';
                      stroke = '#8F846F';
                    } else if (isSelected) {
                      fill = '#3A2E14';
                      stroke = '#F0BE59';
                      strokeWidth = cfg.segmentCount >= 64 ? 1.8 : 2.4;
                    } else if (!isActiveRing && !interactive) {
                      // Title screen artistic alternating cake glaze tones
                      fill = (seg.index + tierNum) % 2 === 0 ? '#1C2F29' : '#223831';
                      stroke = '#C89B3C';
                      strokeWidth = 0.75;
                    }

                    const labelRadius = (innerR + outerR) * 0.5;
                    const labelPos = polarToCartesian(CX, CY, labelRadius, midDeg);

                    // Keep wedge labels razor sharp & proportional to segment arc width
                    const showWordOnWedge = isSolved && cfg.segmentCount <= 8 && isActiveRing;
                    const showNumberLabel =
                      interactive &&
                      isActiveRing &&
                      (cfg.segmentCount <= 32 || loupeZoom || isSelected || seg.index % 4 === 0);

                    const fontSize =
                      cfg.segmentCount === 4
                        ? showWordOnWedge
                          ? 14
                          : 16
                        : cfg.segmentCount === 8
                          ? showWordOnWedge
                            ? 10.5
                            : 13
                          : cfg.segmentCount === 16
                            ? 10.5
                            : cfg.segmentCount === 32
                              ? 8.5
                              : 6.5;

                    return (
                      <g
                        key={seg.index}
                        onClick={() => {
                          if (!interactive) return;
                          if (isActiveRing) {
                            onSelectSegment(seg.index);
                          } else {
                            onSelectTier(tierNum);
                          }
                        }}
                        className={interactive ? 'cursor-pointer' : ''}
                        style={{
                          transition: 'opacity 180ms ease',
                        }}
                      >
                        <path
                          d={pathD}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={strokeWidth}
                          filter={isSelected ? 'url(#softGoldGlow)' : undefined}
                        />

                        {/* Solved gold seam accent near outer crust */}
                        {isSolved && isActiveRing && (
                          <path
                            d={buildAnnularWedgePath(
                              CX,
                              CY,
                              outerR - 4.5,
                              outerR - 1.5,
                              startDeg,
                              endDeg,
                              gapPx + 1.5
                            )}
                            fill="#2F9E66"
                            fillOpacity={0.85}
                            pointerEvents="none"
                          />
                        )}

                        {/* Segment Label */}
                        {showWordOnWedge ? (
                          <text
                            x={labelPos.x}
                            y={labelPos.y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="#16211D"
                            fontSize={fontSize}
                            fontWeight={700}
                            letterSpacing="0.06em"
                            transform={`rotate(${midDeg}, ${labelPos.x}, ${labelPos.y})`}
                            pointerEvents="none"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {seg.clue.answer}
                          </text>
                        ) : showNumberLabel ? (
                          <text
                            x={labelPos.x}
                            y={labelPos.y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill={
                              isSolved
                                ? '#182420'
                                : isRevealed
                                  ? '#2C2A25'
                                  : isSelected
                                    ? '#F7D07A'
                                    : '#A3B8B0'
                            }
                            fontSize={fontSize}
                            fontWeight={isSelected || isSolved ? 700 : 500}
                            transform={`rotate(${midDeg}, ${labelPos.x}, ${labelPos.y})`}
                            pointerEvents="none"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {isSolved ? '✓' : seg.index + 1}
                          </text>
                        ) : null}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </g>

          {/* Celebratory Snap Ring Burst on Solve */}
          {showBurst && interactive && (
            <circle
              cx={CX}
              cy={CY}
              r={activeConfig.ringOuterRadius + 4}
              fill="none"
              stroke="#E5B24C"
              strokeWidth={3}
              className="animate-ring-burst"
              style={{ transformOrigin: `${CX}px ${CY}px` }}
              pointerEvents="none"
            />
          )}

          {/* Center Cake Medallion Hub */}
          <circle
            cx={CX}
            cy={CY}
            r={50}
            fill="url(#cakeCenterHub)"
            stroke="url(#brassRim)"
            strokeWidth={2}
          />
          <circle
            cx={CX}
            cy={CY}
            r={43}
            fill="none"
            stroke="#C99A3B"
            strokeOpacity={0.3}
            strokeWidth={0.8}
          />
          <text
            x={CX}
            y={CY - 8}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#E6BC64"
            fontSize={10}
            fontWeight={600}
            letterSpacing="0.14em"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            {interactive ? `TIER ${activeTier}` : 'XXL'}
          </text>
          <text
            x={CX}
            y={CY + 10}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#F4EFE6"
            fontSize={16}
            fontWeight={700}
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {interactive
              ? `${activeProgress.segments.filter((s) => s.status !== 'unsolved').length}/${activeConfig.segmentCount}`
              : totalModeSegments}
          </text>

          {/* Fixed 12 O'Clock Brass Selection Needle */}
          {interactive && (
            <g pointerEvents="none">
              <polygon
                points={`${CX - 8},${pointerTipY - 12} ${CX + 8},${pointerTipY - 12} ${CX},${pointerTipY + 4}`}
                fill="#F0BE59"
                stroke="#111A17"
                strokeWidth={1.5}
              />
            </g>
          )}
        </g>
      </svg>

      {/* Subtle Bottom-Left Board View Controls (non-occluding, functional) */}
      {interactive && activeTier >= 3 && (
        <div className="absolute bottom-2 left-2.5 sm:bottom-4 sm:left-4 flex items-center gap-2 z-10">
          <div className="flex items-center p-0.5 sm:p-1 rounded-lg bg-[#121D1A]/90 border border-[#C99A3B]/25">
            <button
              type="button"
              onClick={() => loupeZoom && onToggleLoupe()}
              className={`px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !loupeZoom
                  ? 'bg-[#E0A538] text-[#111916] font-semibold'
                  : 'text-[#C5D1CC] hover:text-[#F4EFE6]'
              }`}
            >
              Full
              <span className="hidden sm:inline"> Wheel</span>
            </button>
            <button
              type="button"
              onClick={() => !loupeZoom && onToggleLoupe()}
              className={`px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                loupeZoom
                  ? 'bg-[#E0A538] text-[#111916] font-semibold'
                  : 'text-[#C5D1CC] hover:text-[#F4EFE6]'
              }`}
            >
              Loupe
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
