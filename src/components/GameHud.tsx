import React from 'react';
import type { ReactionKind, TargetFps, TimeMoodId } from '../game/protocol';
import {
  CHECKIN_SPOTS,
  LANTERN_GATES,
  MOOD_PRESETS,
  WORLD_RADIUS,
  WORLD_REGIONS,
  type CheckInSpot,
  type GateDefinition,
} from '../game/rules';
import type { CameraMode } from '../three/LakeSceneEngine';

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
  fishingActive: boolean;
  chatOpen: boolean;
  unreadChat: number;
  orbitActive: boolean;
  visitedCheckIns: string[];
  nearbyCheckIn: CheckInSpot | null;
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
  onPause: () => void;
  onToggleDock: () => void;
  onToggleChat: () => void;
  onCheckIn: (spotId: string) => void;
  onResetOrbit: () => void;
  onOpenLantern: () => void;
  onOpenFishing: () => void;
  onOpenActivities: () => void;
  onOpenTelepathy: () => void;
  onOpenJournal: () => void;
  onOpenRoom: () => void;
  onCycleCamera: () => void;
  onSendReaction: (kind: ReactionKind) => void;
}

const CAMERA_LABEL: Record<CameraMode, string> = {
  chase: 'Theo thuyền',
  romantic: 'Gần hơn',
  firstPerson: 'Góc nhìn 1',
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
}: {
  boatPos: { x: number; z: number; heading: number };
  completedGates: string[];
  visitedCheckIns: string[];
  nextGate: { gate: GateDefinition; distance: number; angle: number } | null;
  currentRegionName: string;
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
        className="w-[104px] h-[104px] rounded-full border border-[#e9c47b]/30 relative overflow-hidden"
        style={{ backgroundColor: 'rgba(11, 16, 26, 0.78)' }}
        aria-label="La bàn hải đồ vịnh hồ"
      >
        <svg width="104" height="104" viewBox="0 0 104 104" className="block">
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

          {/* 10 scenic check-in diamond beacons */}
          {CHECKIN_SPOTS.map((spot) => {
            const p = toMap(spot.x, spot.z);
            const visited = visitedSet.has(spot.id);
            return (
              <g key={spot.id} transform={`translate(${p.cx.toFixed(1)}, ${p.cy.toFixed(1)}) rotate(45)`}>
                <rect
                  x="-1.7"
                  y="-1.7"
                  width="3.4"
                  height="3.4"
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
  fishingActive,
  chatOpen,
  unreadChat,
  orbitActive,
  visitedCheckIns,
  nearbyCheckIn,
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
  onPause,
  onToggleDock,
  onToggleChat,
  onCheckIn,
  onResetOrbit,
  onOpenLantern,
  onOpenFishing,
  onOpenActivities,
  onOpenTelepathy,
  onOpenJournal,
  onOpenRoom,
  onCycleCamera,
  onSendReaction,
}: GameHudProps) {
  const nearbyVisited = nearbyCheckIn ? visitedCheckIns.includes(nearbyCheckIn.id) : false;
  return (
    <div className="fixed inset-0 z-20 pointer-events-none">
      {/* Top-Left compact perimeter metrics cluster */}
      <div className="absolute top-4 left-4 md:top-5 md:left-6 flex flex-col gap-1.5">
        <div
          className="px-4 py-2.5 rounded-lg border border-[#e9c47b]/25 flex items-baseline gap-5"
          style={{ backgroundColor: 'rgba(13, 17, 25, 0.78)' }}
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

        {/* Quiet unboxed metadata line below */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#f0e9da]/85 hud-text-shadow px-1">
          <span>{MOOD_PRESETS[moodId].label}</span>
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
      <div className="absolute top-4 right-4 md:top-5 md:right-6 flex flex-col items-end gap-2.5">
        <div className="flex items-center gap-2 pointer-events-auto">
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
            className="h-10 px-2.5 rounded-lg border border-[#e9c47b]/35 text-[11px] font-semibold tracking-wide text-[#e9c47b] tabular-nums hover:border-[#e9c47b]/75 transition-colors cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
          >
            {targetFps}Hz
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={musicEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
            title="Nhạc nền lãng mạn [N]"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMusic();
            }}
            className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              musicEnabled && !muted
                ? 'border-[#e9c47b]/55 text-[#e9c47b]'
                : 'border-[#e9c47b]/25 text-[#9ca4b3]'
            } hover:border-[#e9c47b]/75`}
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
              {(!musicEnabled || muted) && <line x1="3" y1="3" x2="21" y2="21" />}
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title="Âm thanh [M]"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 rounded-lg border border-[#e9c47b]/25 flex items-center justify-center text-[#f6f0e4] hover:border-[#e9c47b]/60 transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
          >
            {muted ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M18.8 5.2a9 9 0 0 1 0 13.6" />
              </svg>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Đổi thời gian trong ngày"
            title="Đổi giờ [T]"
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleMood();
            }}
            className="w-10 h-10 rounded-lg border border-[#e9c47b]/25 flex items-center justify-center text-[#f6f0e4] hover:border-[#e9c47b]/60 transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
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
            className="w-10 h-10 rounded-lg border border-[#e9c47b]/25 flex items-center justify-center text-[#f6f0e4] hover:border-[#e9c47b]/60 transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(13, 17, 25, 0.8)' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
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
      </div>

      {/* Quiet bottom-right free-look camera hint */}
      {orbitActive && (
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

      {/* Bottom collapsible control dock (Zero viewport occlusion) */}
      <div
        className="fixed bottom-4 left-1/2 flex flex-col items-center gap-1.5 max-w-[94vw] transition-transform duration-200 ease-out"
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
          className="pointer-events-auto flex items-center gap-1.5 md:gap-2 px-3 py-2 rounded-lg border border-[#e9c47b]/28 overflow-x-auto max-w-[94vw]"
          style={{ backgroundColor: 'rgba(13, 17, 25, 0.86)' }}
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenLantern();
            }}
            className="px-3.5 py-2 rounded-md bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Thả đèn [E]
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="dock-fishing-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenFishing();
            }}
            className={`px-3 py-2 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              fishingActive
                ? 'border-[#e9c47b] bg-[#e9c47b]/18 text-[#e9c47b]'
                : 'border-[#e9c47b]/25 text-[#f6f0e4] hover:border-[#e9c47b]/60'
            }`}
          >
            Câu cá [F]
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="dock-activities-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenActivities();
            }}
            className="px-3 py-2 rounded-md border border-[#e9c47b]/25 text-[#f6f0e4] text-xs font-medium hover:border-[#e9c47b]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Hoạt động [G]
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenTelepathy();
            }}
            className="px-3 py-2 rounded-md border border-[#e9c47b]/25 text-[#f6f0e4] text-xs font-medium hover:border-[#e9c47b]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Câu hỏi đôi [Q]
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
            data-testid="dock-journal-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenJournal();
            }}
            className="px-3 py-2 rounded-md border border-[#e9c47b]/25 text-[#f6f0e4] text-xs font-medium hover:border-[#e9c47b]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Nhật ký {unlockedCount}/{totalGatesCount} [J]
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
            {roomCode ? `Phòng ${roomCode}` : 'Mời đôi'}
          </button>
        </div>
      </div>
    </div>
  );
}
