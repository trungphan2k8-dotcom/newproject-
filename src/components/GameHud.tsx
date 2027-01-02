import React, { useRef, useState } from 'react';
import type {
  JoystickSettings,
  ReactionKind,
  SeasonId,
  SmartContextAction,
  TargetFps,
  TimeMoodId,
  TraversalMode,
} from '../game/protocol';
import {
  CHECKIN_SPOTS,
  LANTERN_GATES,
  MOOD_PRESETS,
  SEASON_FESTIVALS,
  STAMINA_MAX,
  WORLD_RADIUS,
  WORLD_REGIONS,
  applyJoystickDeadzone,
  type CheckInSpot,
  type GateDefinition,
} from '../game/rules';
import type { CameraMode, FishingVisualState, InteractTargetInfo } from '../three/LakeSceneEngine';
import type { HubTab } from './GameModals';

interface FloatingReaction {
  id: string;
  sender: string;
  kind: ReactionKind;
}

interface GameHudProps {
  harmonyScore: number;
  completedGates: string[];
  totalGatesCount: number;
  lanternsCount: number;
  unlockedCount: number;
  syncStreak: number;
  roomCode: string | null;
  playerCount: number;
  partnerName: string | null;
  moodId: TimeMoodId;
  cameraMode: CameraMode;
  targetFps: TargetFps;
  muted: boolean;
  musicEnabled: boolean;
  dockOpen: boolean;
  mobileMode: boolean;
  fishingActive: boolean;
  fishingPhase: FishingVisualState;
  isSleeping: boolean;
  chatOpen: boolean;
  unreadChat: number;
  orbitActive: boolean;
  visitedCheckIns: string[];
  nearbyCheckIn: CheckInSpot | null;
  autoSteerSpotName: string | null;
  toastText: string | null;
  reactions: FloatingReaction[];
  copiedRoom: boolean;
  boatPos: { x: number; z: number; heading: number };
  nextGate: { gate: GateDefinition; distance: number; angle: number } | null;
  currentRegionName: string;
  onCopyRoom: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onCycleMood: () => void;
  onCycleFps: () => void;
  onToggleMobileMode: () => void;
  onPause: () => void;
  onToggleDock: () => void;
  onToggleChat: () => void;
  onCheckIn: (spotId: string) => void;
  onCancelAutoSteer: () => void;
  onResetOrbit: () => void;
  onOpenHub: (tab?: HubTab) => void;
  onOpenLantern: () => void;
  onOpenFishing: () => void;
  onReel: () => void;
  onToggleSleep: () => void;
  onOpenRoom: () => void;
  onCycleCamera: () => void;
  onTakePhoto: () => void;
  onSendReaction: (kind: ReactionKind) => void;
  onTouchInput: (input: { forward: number; turn: number; boost?: boolean; dive?: boolean; surface?: boolean }) => void;
  stamina: number;
  traversalMode: TraversalMode;
  smartContext: SmartContextAction;
  seasonId: SeasonId;
  joystickSettings: JoystickSettings;
  activeTripTitle: string | null;
  slalomProgress: { active: boolean; passed: number; total: number; elapsedSec: number } | null;
  onSmartContextAction: () => void;
  onTraversalAction: (target: 'board' | 'disembark' | 'swim' | 'dive' | 'surface' | 'toggle') => void;
  onCycleSeason: () => void;
  interactTarget: InteractTargetInfo | null;
  seatedProp: 'bench' | 'swing' | null;
  onTriggerInteractTarget: () => void;
}

const CAMERA_LABEL: Record<CameraMode, string> = {
  chase: 'Theo sau',
  romantic: 'Gần hơn',
  firstPerson: 'Góc nhân vật',
  aerial: 'Toàn cảnh',
};

const REACTION_LABEL: Record<ReactionKind, string> = {
  heart: 'Thương',
  spark: 'Lung linh',
  kiss: 'Hôn gió',
  wave: 'Vẫy tay',
};

function ReactionGlyph({ kind }: { kind: ReactionKind }) {
  if (kind === 'heart') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="#e28b7c" aria-hidden="true">
        <path d="M12 21s-7.2-4.6-9.4-9C.9 8.5 3.1 4.8 6.8 4.8c2 0 3.7 1.1 5.2 2.9 1.5-1.8 3.2-2.9 5.2-2.9 3.7 0 5.9 3.7 4.2 7.2-2.2 4.4-9.4 9-9.4 9z" />
      </svg>
    );
  }
  if (kind === 'spark') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="#e9c47b" aria-hidden="true">
        <path d="M12 2l2.6 6.8L22 12l-7.4 3.2L12 22l-2.6-6.8L2 12l7.4-3.2L12 2z" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f6f0e4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5c1 1.3 2.2 1.9 3.5 1.9s2.5-.6 3.5-1.9" />
      <circle cx="9.2" cy="10" r="1" fill="#f6f0e4" />
      <circle cx="14.8" cy="10" r="1" fill="#f6f0e4" />
    </svg>
  );
}

function MiniMapRadar({
  boatPos,
  completedGates,
  visitedCheckIns,
  nextGate,
  currentRegionName,
  compact,
}: {
  boatPos: { x: number; z: number; heading: number };
  completedGates: string[];
  visitedCheckIns: string[];
  nextGate: { gate: GateDefinition; distance: number; angle: number } | null;
  currentRegionName: string;
  compact: boolean;
}) {
  const completedSet = new Set(completedGates);
  const visitedSet = new Set(visitedCheckIns);
  const toMap = (x: number, z: number) => ({
    cx: 52 + (x / WORLD_RADIUS) * 44,
    cy: 52 + (z / WORLD_RADIUS) * 44,
  });
  const boatPt = toMap(boatPos.x, boatPos.z);
  const targetPt = nextGate ? toMap(nextGate.gate.x, nextGate.gate.z) : null;
  const headingDeg = (-boatPos.heading * 180) / Math.PI;

  return (
    <div className="flex flex-col items-end gap-1 select-none">
      <div
        className={`${compact ? 'w-[82px] h-[82px]' : 'w-[104px] h-[104px]'} rounded-full border border-[#e9c47b]/30 relative overflow-hidden`}
        style={{ backgroundColor: 'rgba(11, 16, 26, 0.78)' }}
        aria-label="La bàn hải đồ vịnh hồ"
      >
        <svg viewBox="0 0 104 104" className="w-full h-full block">
          <circle cx="52" cy="52" r="46" fill="none" stroke="#e9c47b" strokeOpacity="0.14" strokeWidth="1" />
          <circle cx="52" cy="52" r="24" fill="none" stroke="#e9c47b" strokeOpacity="0.12" strokeDasharray="2 3" strokeWidth="1" />
          <line x1="52" y1="8" x2="52" y2="96" stroke="#e9c47b" strokeOpacity="0.09" strokeWidth="1" />
          <line x1="8" y1="52" x2="96" y2="52" stroke="#e9c47b" strokeOpacity="0.09" strokeWidth="1" />
          <text x="52" y="12" textAnchor="middle" fill="#c7beab" fontSize="7" fontFamily="sans-serif" letterSpacing="0.08em">
            B
          </text>

          {/* 5 named archipelago regions */}
          {WORLD_REGIONS.map((region) => {
            const p = toMap(region.x, region.z);
            return (
              <circle
                key={region.id}
                cx={p.cx}
                cy={p.cy}
                r="2.6"
                fill="#7d98ad"
                fillOpacity="0.42"
              />
            );
          })}

          {/* Guiding route line to next uncompleted story gate */}
          {targetPt && (
            <line
              x1={boatPt.cx}
              y1={boatPt.cy}
              x2={targetPt.cx}
              y2={targetPt.cy}
              stroke="#e9c47b"
              strokeOpacity="0.42"
              strokeDasharray="2 2.5"
              strokeWidth="1"
            />
          )}

          {/* 50 scenic check-in diamond beacons */}
          {CHECKIN_SPOTS.map((spot) => {
            const p = toMap(spot.x, spot.z);
            const visited = visitedSet.has(spot.id);
            return (
              <g key={spot.id} transform={`translate(${p.cx.toFixed(1)}, ${p.cy.toFixed(1)}) rotate(45)`}>
                <rect
                  x="-1.25"
                  y="-1.25"
                  width="2.5"
                  height="2.5"
                  fill={visited ? '#79b897' : '#f5b8c6'}
                  fillOpacity={visited ? 0.72 : 0.9}
                />
              </g>
            );
          })}

          {/* Lantern gates */}
          {LANTERN_GATES.map((gate) => {
            const p = toMap(gate.x, gate.z);
            const done = completedSet.has(gate.id);
            const isTarget = nextGate?.gate.id === gate.id;
            return (
              <g key={gate.id}>
                {isTarget && (
                  <circle cx={p.cx} cy={p.cy} r="5.2" fill="none" stroke="#e9c47b" strokeOpacity="0.7" strokeWidth="1" />
                )}
                <circle
                  cx={p.cx}
                  cy={p.cy}
                  r={isTarget ? 2.6 : 1.7}
                  fill={done ? '#79b897' : isTarget ? '#f2cf84' : '#d2a266'}
                  fillOpacity={done ? 0.85 : isTarget ? 1 : 0.6}
                />
              </g>
            );
          })}

          {/* Player boat directional triangle */}
          <g transform={`translate(${boatPt.cx.toFixed(1)}, ${boatPt.cy.toFixed(1)}) rotate(${headingDeg.toFixed(1)})`}>
            <polygon points="0,-5.4 3.6,3.8 0,1.9 -3.6,3.8" fill="#f6f0e4" stroke="#151a26" strokeWidth="0.8" />
          </g>
        </svg>
      </div>

      <div className="text-right hud-text-shadow leading-tight">
        <div className="text-[11px] font-medium text-[#f6f0e4]/95">{currentRegionName}</div>
        {nextGate ? (
          <div className="text-[10px] text-[#e9c47b] tabular-nums">
            {Math.round(nextGate.distance)} m · {nextGate.gate.label}
          </div>
        ) : (
          <div className="text-[10px] text-[#a7d4b8]">Đã sáng đủ 10 cổng sen</div>
        )}
      </div>
    </div>
  );
}

function VirtualJoystick({
  settings,
  onChange,
}: {
  settings: JoystickSettings;
  onChange: (vec: { forward: number; turn: number }) => void;
}) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const sizePx = settings.sizePx;
  const maxRadius = Math.max(32, Math.round(sizePx * 0.4));
  const knobPx = Math.max(34, Math.round(sizePx * 0.36));
  const guidePx = Math.round(sizePx * 0.72);
  const activeAngleDeg = (Math.atan2(knob.y, knob.x) * 180) / Math.PI + 90;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    const rawX = dx / maxRadius;
    const rawY = dy / maxRadius;
    const filtered = applyJoystickDeadzone(rawX, rawY, settings.deadzone);
    setKnob({ x: dx, y: dy, active: true });
    onChange({
      forward: -filtered.y,
      turn: -filtered.x,
    });
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onChange({ forward: 0, turn: 0 });
  };

  return (
    <div
      ref={padRef}
      data-testid="mobile-joystick"
      onPointerDown={(e) => {
        if (pointerIdRef.current !== null && pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        pointerIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        reset();
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        reset();
      }}
      onLostPointerCapture={() => {
        if (pointerIdRef.current !== null) reset();
      }}
      className="pointer-events-auto touch-none select-none rounded-full border border-[#e9c47b]/45 relative flex items-center justify-center shadow-lg"
      style={{
        width: `${sizePx}px`,
        height: `${sizePx}px`,
        opacity: settings.opacity,
        backgroundColor: 'rgba(13, 17, 25, 0.74)',
      }}
      aria-label="Cần điều khiển cảm ứng 360 độ"
    >
      {/* 8 subtle compass guide dots showing true 360-degree omnidirectional range */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <span
          key={deg}
          className="absolute w-1 h-1 rounded-full bg-[#e9c47b]/35 pointer-events-none"
          style={{
            transform: `rotate(${deg}deg) translateY(-${Math.round(sizePx * 0.43)}px)`,
          }}
        />
      ))}
      <div
        className="rounded-full border border-dashed border-[#e9c47b]/25 pointer-events-none"
        style={{ width: `${guidePx}px`, height: `${guidePx}px` }}
      />
      {knob.active && Math.hypot(knob.x, knob.y) > 4 && (
        <span
          className="absolute w-2.5 h-2.5 rounded-full bg-[#e9c47b] shadow-md pointer-events-none"
          style={{
            transform: `rotate(${activeAngleDeg}deg) translateY(-${Math.round(sizePx * 0.44)}px)`,
          }}
        />
      )}
      <div
        className={`rounded-full border transition-colors pointer-events-none flex items-center justify-center ${
          knob.active
            ? 'border-[#e9c47b] bg-[#e9c47b]/35'
            : 'border-[#e9c47b]/55 bg-[#e9c47b]/20'
        }`}
        style={{
          width: `${knobPx}px`,
          height: `${knobPx}px`,
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      >
        <div className="w-3.5 h-3.5 rounded-full bg-[#e9c47b]" />
      </div>
    </div>
  );
}

const TRAVERSAL_LABEL: Record<TraversalMode, string> = {
  boat: 'Trên thuyền',
  land: 'Dạo trên đảo',
  swim: 'Đang bơi',
  dive: 'Lặn sâu',
};

export function GameHud({
  harmonyScore,
  completedGates,
  totalGatesCount,
  lanternsCount,
  unlockedCount,
  syncStreak,
  roomCode,
  playerCount,
  partnerName,
  moodId,
  cameraMode,
  targetFps,
  muted,
  musicEnabled,
  dockOpen,
  mobileMode,
  fishingActive,
  fishingPhase,
  isSleeping,
  chatOpen,
  unreadChat,
  orbitActive,
  visitedCheckIns,
  nearbyCheckIn,
  autoSteerSpotName,
  toastText,
  reactions,
  copiedRoom,
  boatPos,
  nextGate,
  currentRegionName,
  onCopyRoom,
  onToggleMute,
  onToggleMusic,
  onCycleMood,
  onCycleFps,
  onToggleMobileMode,
  onPause,
  onToggleDock,
  onToggleChat,
  onCheckIn,
  onCancelAutoSteer,
  onResetOrbit,
  onOpenHub,
  onOpenLantern,
  onOpenFishing,
  onReel,
  onToggleSleep,
  onOpenRoom,
  onCycleCamera,
  onTakePhoto,
  onSendReaction,
  onTouchInput,
  stamina,
  traversalMode,
  smartContext,
  seasonId,
  joystickSettings,
  activeTripTitle,
  slalomProgress,
  onSmartContextAction,
  onTraversalAction,
  onCycleSeason,
  interactTarget,
  seatedProp,
  onTriggerInteractTarget,
}: GameHudProps) {
  const nearbyVisited = nearbyCheckIn ? visitedCheckIns.includes(nearbyCheckIn.id) : false;
  const [touchBoost, setTouchBoost] = useState(false);
  const boostPointerRef = useRef<number | null>(null);
  const joyVecRef = useRef({ forward: 0, turn: 0 });
  const staminaPct = Math.max(0, Math.min(100, Math.round((stamina / STAMINA_MAX) * 100)));
  const seasonDef = SEASON_FESTIVALS.find((s) => s.id === seasonId) ?? SEASON_FESTIVALS[0];
  return (
    <div className="fixed inset-0 z-20 pointer-events-none">
      {/* Top-Left compact perimeter metrics + Stamina + Prominent Sleep CTA */}
      <div className="absolute top-3 left-3 md:top-5 md:left-6 flex flex-col gap-1.5 max-w-[66vw]">
        <div
          className={`${mobileMode ? 'px-3 py-1.5 gap-3' : 'px-4 py-2.5 gap-5'} rounded-lg border border-[#e9c47b]/25 flex items-baseline`}
          style={{ backgroundColor: 'rgba(13, 17, 25, 0.82)' }}
        >
          <div>
            <div className="text-[10px] tracking-wider uppercase text-[#c7beab]">Đồng điệu</div>
            <div
              data-testid="harmony-score"
              className="font-display text-2xl leading-none font-semibold text-[#f6f0e4] tabular-nums"
            >
              {Math.round(harmonyScore)}
            </div>
          </div>

          <div className="h-6 w-px bg-[#e9c47b]/20" aria-hidden="true" />

          <div>
            <div className="text-[10px] tracking-wider uppercase text-[#c7beab]">Cổng sen</div>
            <div
              data-testid="gates-count"
              className="font-display text-2xl leading-none font-semibold text-[#f6f0e4] tabular-nums"
            >
              {completedGates.length}/{totalGatesCount}
            </div>
          </div>

          <div className="h-6 w-px bg-[#e9c47b]/20" aria-hidden="true" />

          <div>
            <div className="text-[10px] tracking-wider uppercase text-[#c7beab]">Đèn ước</div>
            <div
              data-testid="lanterns-count"
              className="font-display text-2xl leading-none font-semibold text-[#f6f0e4] tabular-nums"
            >
              {lanternsCount}
            </div>
          </div>
        </div>

        {/* Stamina bar + Prominent Sleep / Rest CTA + Season selector */}
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
          <div
            data-testid="stamina-bar"
            className="px-2.5 py-1.5 rounded-lg border border-[#e9c47b]/25 flex items-center gap-2 min-w-[144px]"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.82)' }}
            title="Thể lực dùng cho bơi lội, lặn và tăng tốc"
          >
            <span className="text-[10px] uppercase tracking-wider text-[#c7beab] shrink-0">Thể lực</span>
            <div className="w-16 h-2 rounded-sm bg-white/10 overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${staminaPct}%`,
                  backgroundColor: staminaPct < 25 ? '#e07a6e' : staminaPct < 55 ? '#e9c47b' : '#79b897',
                }}
              />
            </div>
            <span className="text-[11px] font-semibold text-[#f6f0e4] tabular-nums">{staminaPct}%</span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            data-testid="prominent-sleep-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSleep();
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              isSleeping
                ? 'border-[#e9c47b] bg-[#e9c47b] text-[#151821]'
                : 'border-[#e9c47b]/55 text-[#e9c47b] hover:bg-[#e9c47b]/16'
            }`}
            style={{ backgroundColor: isSleeping ? undefined : 'rgba(18, 23, 36, 0.9)' }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
            <span>{isSleeping ? 'Ngồi dậy' : 'Ngủ / Nghỉ'}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="season-cycle-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleSeason();
            }}
            className="px-2.5 py-1.5 rounded-lg border border-white/18 text-[11px] font-medium text-[#f0e9da] hover:border-[#e9c47b]/55 transition-colors cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.82)' }}
            title={seasonDef.festivalTitle}
          >
            {seasonDef.name}
          </button>
        </div>

        {/* Quiet unboxed metadata line below */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#f0e9da]/85 hud-text-shadow px-0.5">
          <span>{MOOD_PRESETS[moodId].label}</span>
          <span aria-hidden="true">·</span>
          <span>{TRAVERSAL_LABEL[traversalMode]}</span>
          <span aria-hidden="true">·</span>
          <span>{currentRegionName}</span>
          {syncStreak > 1 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#e9c47b]">Nhịp đôi ×{syncStreak}</span>
            </>
          )}
          {roomCode && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCopyRoom();
                }}
                className="pointer-events-auto underline decoration-[#e9c47b]/50 hover:text-[#e9c47b] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedRoom ? 'Đã chép mã' : `Mã ${roomCode}`}
              </button>
              <span aria-hidden="true">·</span>
              <span>{playerCount}/2{partnerName ? ` cùng ${partnerName}` : ''}</span>
            </>
          )}
        </div>
      </div>

      {/* Top-Right square SVG utility icon controls + radial archipelago compass */}
      <div className="absolute top-3 right-3 md:top-5 md:right-6 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5 md:gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-mode-btn"
            aria-label={mobileMode ? 'Tắt chế độ điện thoại' : 'Bật chế độ điện thoại'}
            title={mobileMode ? 'Chế độ điện thoại (đang bật)' : 'Bật chế độ điện thoại'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMobileMode();
            }}
            className={`h-9 md:h-10 px-2.5 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mobileMode
                ? 'border-[#79b897]/75 text-[#a7d4b8]'
                : 'border-[#e9c47b]/30 text-[#d8d2c5] hover:border-[#e9c47b]/70'
            }`}
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="6" y="2" width="12" height="20" rx="2" />
              <line x1="12" y1="18" x2="12.01" y2="18" />
            </svg>
            <span className="hidden sm:inline">{mobileMode ? 'Điện thoại' : 'Mobile'}</span>
          </button>

          {!mobileMode && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="fps-toggle-btn"
              aria-label={`Tần số khung hình ${targetFps}Hz — nhấn để đổi`}
              title="Đổi giới hạn FPS (45 / 60 / 120Hz)"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleFps();
              }}
              className="h-9 md:h-10 px-2.5 rounded-lg border border-[#e9c47b]/35 text-[11px] font-semibold tracking-wide text-[#e9c47b] tabular-nums hover:border-[#e9c47b]/75 transition-colors cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
            >
              {targetFps}Hz
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            aria-label={musicEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
            title="Nhạc nền lãng mạn [N]"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMusic();
            }}
            className={`w-9 h-9 md:w-10 md:h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              musicEnabled && !muted
                ? 'border-[#e9c47b]/55 text-[#e9c47b]'
                : 'border-[#e9c47b]/25 text-[#9ca4b3]'
            } hover:border-[#e9c47b]/75`}
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
              {(!musicEnabled || muted) && <line x1="3" y1="3" x2="21" y2="21" />}
            </svg>
          </button>

          {!mobileMode && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              title="Âm thanh [M]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-9 h-9 md:w-10 md:h-10 rounded-lg border border-[#e9c47b]/25 flex items-center justify-center text-[#f6f0e4] hover:border-[#e9c47b]/60 transition-colors cursor-pointer"
              style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
            >
              {muted ? (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  <path d="M18.8 5.2a9 9 0 0 1 0 13.6" />
                </svg>
              )}
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            aria-label="Đổi thời gian trong ngày"
            title="Đổi giờ [T]"
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleMood();
            }}
            className="w-9 h-9 md:w-10 md:h-10 rounded-lg border border-[#e9c47b]/25 flex items-center justify-center text-[#f6f0e4] hover:border-[#e9c47b]/60 transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4.5" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Tạm dừng trò chơi"
            title="Tạm dừng [P]"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-9 h-9 md:w-10 md:h-10 rounded-lg border border-[#e9c47b]/25 flex items-center justify-center text-[#f6f0e4] hover:border-[#e9c47b]/60 transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <line x1="8" y1="5" x2="8" y2="19" />
              <line x1="16" y1="5" x2="16" y2="19" />
            </svg>
          </button>
        </div>

        <MiniMapRadar
          boatPos={boatPos}
          completedGates={completedGates}
          visitedCheckIns={visitedCheckIns}
          nextGate={nextGate}
          currentRegionName={currentRegionName}
          compact={mobileMode}
        />
      </div>

      {/* Transient toast banner & nearby scenic check-in prompt (top-center) */}
      <div className="absolute top-16 md:top-5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none">
        {toastText && (
          <div
            className="px-4 py-2 rounded-lg border border-[#e9c47b]/35 text-xs md:text-sm text-[#f6f0e4] whitespace-nowrap shadow-md"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.86)' }}
          >
            {toastText}
          </div>
        )}
        {nearbyCheckIn && (
          <div
            data-testid="checkin-banner"
            className="pointer-events-auto px-4 py-2.5 rounded-lg border border-[#f5b8c6]/45 flex items-center gap-3.5 shadow-lg max-w-[90vw]"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.88)' }}
          >
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-[#f5b8c6]">
                Điểm check-in · {nearbyCheckIn.regionName}
              </div>
              <div className="font-display text-lg leading-tight font-semibold text-[#f6f0e4] truncate">
                {nearbyCheckIn.name}
              </div>
            </div>
            {nearbyVisited ? (
              <span className="text-xs text-[#79b897] font-medium shrink-0 whitespace-nowrap">
                Đã check-in
              </span>
            ) : (
              <button
                type="button"
                tabIndex={-1}
                data-testid="checkin-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCheckIn(nearbyCheckIn.id);
                }}
                className="px-3.5 py-1.5 rounded-md bg-[#f5b8c6] text-[#171822] text-xs font-semibold hover:bg-[#fad0da] transition-colors shrink-0 whitespace-nowrap cursor-pointer"
              >
                Check-in ngay · +{nearbyCheckIn.points}
              </button>
            )}
          </div>
        )}
        {autoSteerSpotName && (
          <div
            data-testid="autosteer-banner"
            className="pointer-events-auto px-3.5 py-2 rounded-lg border border-[#e9c47b]/40 flex items-center gap-3 shadow-lg"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.88)' }}
          >
            <span className="text-xs text-[#f6f0e4]">
              Đang tự lái tới <strong className="text-[#e9c47b]">{autoSteerSpotName}</strong>
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onCancelAutoSteer();
              }}
              className="px-2.5 py-1 rounded border border-white/20 text-[11px] text-[#f6f0e4] hover:border-[#e9c47b] cursor-pointer"
            >
              Dừng
            </button>
          </div>
        )}
        {fishingPhase === 'bite' && (
          <div
            className="pointer-events-auto px-4 py-2 rounded-lg border border-[#f3cb6c]/70 flex items-center gap-3 shadow-lg"
            style={{ backgroundColor: 'rgba(19, 22, 34, 0.9)' }}
          >
            <span className="text-xs font-semibold text-[#ffd985]">Cá đang cắn câu!</span>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onReel();
              }}
              className="px-3.5 py-1.5 rounded-md bg-[#f3cb6c] text-[#151821] text-xs font-bold hover:bg-[#fae094] cursor-pointer"
            >
              Giật cần!
            </button>
          </div>
        )}
        {isSleeping && (
          <div
            data-testid="sleep-banner"
            className="pointer-events-auto px-4 py-2 rounded-lg border border-[#e9c47b]/40 flex items-center gap-3 shadow-lg"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.88)' }}
          >
            <span className="text-xs text-[#f6f0e4]">
              Đang nghỉ ngơi hồi phục thể lực ({staminaPct}%)
            </span>
            <button
              type="button"
              tabIndex={-1}
              data-testid="wake-up-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSleep();
              }}
              className="px-3 py-1 rounded-md bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] transition-colors cursor-pointer whitespace-nowrap"
            >
              Thức dậy
            </button>
          </div>
        )}
        {activeTripTitle && (
          <div
            className="px-3.5 py-1.5 rounded-lg border border-[#79b897]/40 text-xs text-[#a7d4b8] shadow-md"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.86)' }}
          >
            {activeTripTitle}
          </div>
        )}
        {slalomProgress && slalomProgress.active && (
          <div
            data-testid="slalom-banner"
            className="px-4 py-2 rounded-lg border border-[#e9c47b]/55 text-xs text-[#f6f0e4] flex items-center gap-3 shadow-lg tabular-nums"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.88)' }}
          >
            <span className="font-semibold text-[#e9c47b]">
              Đua phao: {slalomProgress.passed}/{slalomProgress.total} cổng
            </span>
            <span className="text-[#c7beab]">{slalomProgress.elapsedSec.toFixed(1)}s</span>
          </div>
        )}
        {seatedProp && (
          <div
            data-testid="seated-prop-banner"
            className="px-4 py-1.5 rounded-lg border border-[#e9c47b]/40 text-xs text-[#f6f0e4] shadow-md"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.86)' }}
          >
            {seatedProp === 'swing' ? 'Đang đu xích đu · [WASD] để đứng dậy' : 'Đang ngồi ghế gỗ · [WASD] để đứng dậy'}
          </div>
        )}
      </div>

      {/* Subtle UE5 center reticle dot (first-person POV only; highlights amber on interactive targets) */}
      {cameraMode === 'firstPerson' && !isSleeping && (
        <div
          aria-hidden="true"
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center"
        >
          <div
            className={`rounded-full transition-all duration-150 border ${
              interactTarget
                ? 'w-3.5 h-3.5 border-[#e9c47b] bg-[#e9c47b]/30'
                : 'w-1.5 h-1.5 border-white/40 bg-white/55'
            }`}
          />
        </div>
      )}

      {/* UE5-style clickable bottom-center interaction prompt */}
      {interactTarget && !seatedProp && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 pointer-events-auto ${
            mobileMode ? 'bottom-36' : 'bottom-28'
          }`}
        >
          <button
            type="button"
            tabIndex={-1}
            data-testid="ue-interact-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerInteractTarget();
            }}
            className="px-3.5 py-2 rounded-lg border border-[#e9c47b]/65 text-xs font-semibold text-[#f6f0e4] hover:border-[#f5b8c6] hover:text-[#e9c47b] transition-colors flex items-center gap-2 shadow-lg cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.9)' }}
          >
            <span className="inline-flex items-center justify-center w-5 h-5 rounded border border-[#e9c47b]/60 text-[10px] font-bold text-[#e9c47b]">
              {interactTarget.keyHint}
            </span>
            <span>{interactTarget.label}</span>
          </button>
        </div>
      )}

      {/* Quiet bottom-right free-look camera hint */}
      {orbitActive && !mobileMode && (
        <div className="absolute bottom-24 right-4 md:right-6 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            data-testid="reset-orbit-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onResetOrbit();
            }}
            className="px-3 py-1.5 rounded-md border border-[#e9c47b]/30 text-[11px] text-[#e8e1d3] hover:text-[#e9c47b] hover:border-[#e9c47b]/65 transition-colors cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
          >
            Xoay tự do · [R] Đặt lại góc nhìn
          </button>
        </div>
      )}

      {/* Floating couple reaction bursts */}
      <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none">
        {reactions.map((item) => (
          <div
            key={item.id}
            className="reaction-float px-3.5 py-1.5 rounded-lg border border-[#e9c47b]/30 flex items-center gap-2 text-xs text-[#f6f0e4]"
            style={{ backgroundColor: 'rgba(16, 20, 29, 0.86)' }}
          >
            <ReactionGlyph kind={item.kind} />
            <span>
              {item.sender} · {REACTION_LABEL[item.kind]}
            </span>
          </div>
        ))}
      </div>

      {mobileMode ? (
        /* Dedicated Mobile Mode: Bottom-Left Multi-touch Joystick + Bottom-Right Thumb Cluster + Smart Context CTA */
        <>
          <div className="fixed bottom-4 left-4 pointer-events-none">
            <VirtualJoystick
              settings={joystickSettings}
              onChange={(vec) => {
                joyVecRef.current = vec;
                onTouchInput({ ...vec, boost: touchBoost });
              }}
            />
          </div>

          <div className="fixed bottom-4 right-4 flex flex-col items-end gap-2 pointer-events-auto max-w-[60vw]">
            {/* Smart Context CTA */}
            <button
              type="button"
              tabIndex={-1}
              data-testid="mobile-smart-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onSmartContextAction();
              }}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-[#f5b8c6]/60 bg-[#231929] text-[#f5b8c6] text-xs font-bold shadow-lg active:scale-95 whitespace-nowrap"
            >
              {smartContext.label}
            </button>

            <div className="flex flex-wrap justify-end items-center gap-1.5">
              {(traversalMode === 'swim' || traversalMode === 'dive') && (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTraversalAction(traversalMode === 'dive' ? 'surface' : 'dive');
                    }}
                    className="h-11 px-3 rounded-lg border border-[#79b897]/50 text-xs font-semibold text-[#a7d4b8] active:scale-95"
                    style={{ backgroundColor: 'rgba(13, 17, 25, 0.86)' }}
                  >
                    {traversalMode === 'dive' ? 'Nổi lên' : 'Lặn sâu'}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTraversalAction('board');
                    }}
                    className="h-11 px-3 rounded-lg border border-[#e9c47b]/40 text-xs font-semibold text-[#e9c47b] active:scale-95"
                    style={{ backgroundColor: 'rgba(13, 17, 25, 0.86)' }}
                  >
                    Về thuyền
                  </button>
                </>
              )}

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCycleCamera();
                }}
                className="h-11 px-3 rounded-lg border border-[#e9c47b]/30 text-xs font-medium text-[#f6f0e4] active:scale-95"
                style={{ backgroundColor: 'rgba(13, 17, 25, 0.84)' }}
              >
                {CAMERA_LABEL[cameraMode]}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleChat();
                }}
                className={`h-11 px-3 rounded-lg border text-xs font-medium active:scale-95 ${
                  chatOpen
                    ? 'border-[#f5b8c6] bg-[#f5b8c6]/20 text-[#f5b8c6]'
                    : 'border-[#e9c47b]/30 text-[#f6f0e4]'
                }`}
                style={{ backgroundColor: chatOpen ? undefined : 'rgba(13, 17, 25, 0.84)' }}
              >
                Nhắn tin{unreadChat > 0 && !chatOpen ? ` (${unreadChat})` : ''}
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-testid="mobile-hub-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenHub('activities');
                }}
                className="h-12 px-4 rounded-lg bg-[#e9c47b] text-[#151821] text-xs font-bold shadow-lg active:scale-95"
              >
                Tiện ích
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenLantern();
                }}
                className="h-12 px-3 rounded-lg border border-[#e9c47b]/35 text-xs font-semibold text-[#e9c47b] active:scale-95"
                style={{ backgroundColor: 'rgba(13, 17, 25, 0.84)' }}
              >
                Thả đèn
              </button>

              {nearbyCheckIn && !nearbyVisited ? (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onCheckIn(nearbyCheckIn.id);
                  }}
                  className="h-12 px-3.5 rounded-lg bg-[#f5b8c6] text-[#171822] text-xs font-bold active:scale-95"
                >
                  Check-in
                </button>
              ) : (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (fishingPhase === 'bite') onReel();
                    else onOpenFishing();
                  }}
                  className={`h-12 px-3 rounded-lg border text-xs font-semibold active:scale-95 ${
                    fishingPhase === 'bite'
                      ? 'border-[#f3cb6c] bg-[#f3cb6c] text-[#151821]'
                      : 'border-[#e9c47b]/35 text-[#f6f0e4]'
                  }`}
                  style={{ backgroundColor: fishingPhase === 'bite' ? undefined : 'rgba(13, 17, 25, 0.84)' }}
                >
                  {fishingPhase === 'bite' ? 'Giật cần!' : fishingActive ? 'Thu cần' : 'Câu cá'}
                </button>
              )}

              <button
                type="button"
                tabIndex={-1}
                data-testid="mobile-boost-btn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  boostPointerRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  setTouchBoost(true);
                  onTouchInput({ ...joyVecRef.current, boost: true });
                }}
                onPointerUp={(e) => {
                  if (boostPointerRef.current !== e.pointerId) return;
                  e.stopPropagation();
                  boostPointerRef.current = null;
                  setTouchBoost(false);
                  onTouchInput({ ...joyVecRef.current, boost: false });
                }}
                onPointerCancel={() => {
                  boostPointerRef.current = null;
                  setTouchBoost(false);
                  onTouchInput({ ...joyVecRef.current, boost: false });
                }}
                onLostPointerCapture={() => {
                  boostPointerRef.current = null;
                  setTouchBoost(false);
                  onTouchInput({ ...joyVecRef.current, boost: false });
                }}
                className={`h-12 px-3.5 rounded-lg border text-xs font-semibold touch-none select-none ${
                  touchBoost
                    ? 'border-[#79b897] bg-[#79b897]/30 text-[#a7d4b8]'
                    : 'border-[#e9c47b]/35 text-[#f6f0e4]'
                }`}
                style={{ backgroundColor: touchBoost ? undefined : 'rgba(13, 17, 25, 0.84)' }}
              >
                {traversalMode === 'boat' ? 'Lướt sóng' : 'Chạy nhanh'}
              </button>
            </div>
          </div>
        </>
      ) : (
        /* Desktop Streamlined Collapsible Dock centered around Unified Hub + Smart Action */
        <div
          className="fixed bottom-4 left-1/2 flex flex-col items-center gap-1.5 max-w-[96vw] transition-transform duration-200 ease-out"
          style={{
            transform: dockOpen ? 'translate(-50%, 0)' : 'translate(-50%, calc(100% - 30px))',
          }}
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleDock();
            }}
            className="pointer-events-auto px-3 py-1 rounded-t-md border border-b-0 border-[#e9c47b]/25 text-[11px] text-[#e8e1d3] hover:text-[#e9c47b] transition-colors cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.84)' }}
          >
            {dockOpen ? '▾ Ẩn thanh điều khiển' : '▴ Mở điều khiển'}
          </button>

          <div
            className="pointer-events-auto flex items-center gap-1.5 md:gap-2 px-3 py-2 rounded-lg border border-[#e9c47b]/28 overflow-x-auto max-w-[96vw]"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.88)' }}
          >
            <button
              type="button"
              tabIndex={-1}
              data-testid="dock-hub-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenHub('activities');
              }}
              className="px-3.5 py-2 rounded-md bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hộp Tiện Ích [G]
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="smart-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onSmartContextAction();
              }}
              className="px-3 py-2 rounded-md border border-[#f5b8c6]/50 bg-[#24182a] text-[#f5b8c6] text-xs font-semibold hover:border-[#f5b8c6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {smartContext.label} [Q]
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="dock-traversal-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onTraversalAction('toggle');
              }}
              className="px-2.5 py-2 rounded-md border border-[#79b897]/40 text-[#a7d4b8] text-xs font-medium hover:border-[#79b897] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {traversalMode === 'boat' ? 'Rời thuyền' : 'Về thuyền'}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenLantern();
              }}
              className="px-3 py-2 rounded-md border border-[#e9c47b]/30 text-[#e9c47b] text-xs font-medium hover:border-[#e9c47b]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Thả đèn [E]
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="dock-fishing-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                if (fishingPhase === 'bite') onReel();
                else onOpenFishing();
              }}
              className={`px-3 py-2 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                fishingPhase === 'bite'
                  ? 'border-[#f3cb6c] bg-[#f3cb6c] text-[#151821] font-bold'
                  : fishingActive
                  ? 'border-[#e9c47b] bg-[#e9c47b]/18 text-[#e9c47b]'
                  : 'border-[#e9c47b]/25 text-[#f6f0e4] hover:border-[#e9c47b]/60'
              }`}
            >
              {fishingPhase === 'bite' ? 'Giật cần! [Space]' : 'Câu cá [F]'}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="dock-locations-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenHub('locations');
              }}
              className="px-3 py-2 rounded-md border border-[#f5b8c6]/30 text-[#f5b8c6] text-xs font-medium hover:border-[#f5b8c6]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              50 Địa điểm ({visitedCheckIns.length})
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="dock-chat-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleChat();
              }}
              className={`relative px-3 py-2 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chatOpen
                  ? 'border-[#f5b8c6] bg-[#f5b8c6]/18 text-[#f5b8c6]'
                  : 'border-[#e9c47b]/25 text-[#f6f0e4] hover:border-[#e9c47b]/60'
              }`}
            >
              Nhắn tin [V]
              {unreadChat > 0 && !chatOpen && (
                <span className="ml-1.5 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded bg-[#f5b8c6] text-[#171822] text-[10px] font-bold tabular-nums">
                  {unreadChat > 9 ? '9+' : unreadChat}
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="dock-camera-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleCamera();
              }}
              className="px-3 py-2 rounded-md border border-[#e9c47b]/25 text-[#f6f0e4] text-xs font-medium hover:border-[#e9c47b]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {CAMERA_LABEL[cameraMode]} [C]
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="dock-photo-btn"
              title="Chụp ảnh kỷ niệm cùng NPC, thú cưng hoặc cảnh hồ"
              onClick={(e) => {
                e.currentTarget.blur();
                onTakePhoto();
              }}
              className="px-3 py-2 rounded-md border border-[#e9c47b]/30 text-[#f6f0e4] text-xs font-medium hover:border-[#e9c47b]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Chụp ảnh
            </button>

            <div className="h-5 w-px bg-[#e9c47b]/20 shrink-0" aria-hidden="true" />

            <button
              type="button"
              tabIndex={-1}
              aria-label="Gửi cảm xúc Thương"
              title="Thương [1]"
              onClick={(e) => {
                e.currentTarget.blur();
                onSendReaction('heart');
              }}
              className="w-9 h-9 rounded-md border border-[#e9c47b]/22 flex items-center justify-center hover:border-[#e28b7c] transition-colors shrink-0 cursor-pointer"
            >
              <ReactionGlyph kind="heart" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Gửi cảm xúc Lung linh"
              title="Lung linh [2]"
              onClick={(e) => {
                e.currentTarget.blur();
                onSendReaction('spark');
              }}
              className="w-9 h-9 rounded-md border border-[#e9c47b]/22 flex items-center justify-center hover:border-[#e9c47b] transition-colors shrink-0 cursor-pointer"
            >
              <ReactionGlyph kind="spark" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Gửi cảm xúc Hôn gió"
              title="Hôn gió [3]"
              onClick={(e) => {
                e.currentTarget.blur();
                onSendReaction('kiss');
              }}
              className="w-9 h-9 rounded-md border border-[#e9c47b]/22 flex items-center justify-center hover:border-[#f6f0e4] transition-colors shrink-0 cursor-pointer"
            >
              <ReactionGlyph kind="kiss" />
            </button>

            <div className="h-5 w-px bg-[#e9c47b]/20 shrink-0" aria-hidden="true" />

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenRoom();
              }}
              className="px-3 py-2 rounded-md border border-[#e9c47b]/25 text-[#f6f0e4] text-xs font-medium hover:border-[#e9c47b]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {roomCode ? `Phòng ${roomCode}` : `Mời đôi (${unlockedCount}/${totalGatesCount})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
