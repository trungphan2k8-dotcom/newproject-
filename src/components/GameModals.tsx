import React, { useEffect, useRef, useState } from 'react';
import type {
  AvatarCustomization,
  ChatMessage,
  CoupleActivityKind,
  CreatureBondState,
  CreatureHabitat,
  FishCatchRecord,
  JoystickSettings,
  MinigameId,
  NpcState,
  PlayerIdentity,
  RomanticTripId,
  SeasonId,
  TargetFps,
  TelepathySession,
  TraversalMode,
} from '../game/protocol';
import {
  AVATAR_ACCESSORIES,
  AVATAR_COLOR_SWATCHES,
  AVATAR_HAIR_STYLES,
  AVATAR_OUTFIT_STYLES,
  BOAT_RECIPES,
  CHECKIN_SPOTS,
  COUPLE_ACTIVITIES,
  DEFAULT_JOYSTICK_SETTINGS,
  FISH_SPECIES,
  FPS_OPTIONS,
  GIFT_ITEMS,
  LAKE_NPCS,
  LOVE_CREATURES,
  QUICK_CHAT_PHRASES,
  ROMANTIC_TRIPS,
  SEASON_FESTIVALS,
  STORY_CHAPTERS,
  TELEPATHY_QUESTIONS,
  WORLD_REGIONS,
  clampJoystickSettings,
  normalizeRoomCode,
  type BoatRecipeDef,
  type CheckInSpot,
  type StoryChapter,
} from '../game/rules';

export type HubTab =
  | 'activities'
  | 'creatures'
  | 'npcs'
  | 'customize'
  | 'cooking'
  | 'fishing'
  | 'locations'
  | 'journal';

const PANEL_STYLE: React.CSSProperties = {
  backgroundColor: 'rgba(14, 18, 28, 0.94)',
};

const HUE_SWATCHES = [
  { hue: 36, label: 'Vàng hổ phách', hex: '#f0b865' },
  { hue: 12, label: 'Hồng đào', hex: '#e88b76' },
  { hue: 46, label: 'Trăng kem', hex: '#f5dc9f' },
];

export function RoomModal({
  initialName,
  roomCode,
  players,
  error,
  connecting,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onCopyCode,
  onClose,
}: {
  initialName: string;
  roomCode: string | null;
  players: PlayerIdentity[];
  error: string | null;
  connecting: boolean;
  onCreateRoom: (name: string) => void;
  onJoinRoom: (code: string, name: string) => void;
  onLeaveRoom: () => void;
  onCopyCode: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [codeInput, setCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b12]/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="room-modal-title"
        className="modal-enter w-full max-w-md rounded-xl border border-[#e9c47b]/30 p-6 md:p-7 text-[#f6f0e4] shadow-2xl"
        style={PANEL_STYLE}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="room-modal-title" className="font-display text-3xl font-semibold leading-tight">
              Phòng Cặp Đôi
            </h2>
            <p className="mt-1 text-xs text-[#b5bcc8]">
              Tạo mã 4 ký tự để hai người cùng chèo một con thuyền theo thời gian thực.
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại phòng"
            onClick={onClose}
            className="w-8 h-8 rounded-md text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        {roomCode ? (
          <div className="mt-6 space-y-5">
            <div className="rounded-lg border border-[#e9c47b]/25 p-4 text-center bg-[#0d121d]">
              <div className="text-[11px] uppercase tracking-wider text-[#b5bcc8]">Mã phòng của hai bạn</div>
              <div
                data-testid="active-room-code"
                className="mt-1 font-display text-5xl tracking-[0.22em] font-semibold text-[#e9c47b] tabular-nums"
              >
                {roomCode}
              </div>
              <button
                type="button"
                onClick={() => {
                  onCopyCode();
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1800);
                }}
                className="mt-3 px-4 py-1.5 rounded-md border border-[#e9c47b]/40 text-xs text-[#f6f0e4] hover:bg-[#e9c47b]/15 transition-colors cursor-pointer"
              >
                {copied ? 'Đã sao chép mã phòng' : 'Sao chép mã phòng'}
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs text-[#b5bcc8]">Người trên thuyền ({players.length}/2)</div>
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2 border-b border-[#e9c47b]/15 text-sm"
                >
                  <span className="font-medium">{p.name}</span>
                  <span className="text-xs text-[#b5bcc8]">
                    {p.role === 'host' ? 'Chủ phòng' : 'Người thương'}
                  </span>
                </div>
              ))}
              {players.length < 2 && (
                <div className="text-xs text-[#e9c47b]/90 pt-1">
                  Đang chờ người thương nhập mã phòng... Bạn vẫn có thể chèo thuyền trước.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onLeaveRoom}
                className="px-4 py-2.5 rounded-lg border border-white/15 text-xs text-[#c7cdd8] hover:text-white transition-colors cursor-pointer"
              >
                Rời phòng
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-lg bg-[#e9c47b] text-[#151821] text-sm font-semibold hover:bg-[#f2d291] transition-colors cursor-pointer"
              >
                Vào hồ hoàng hôn
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <label className="block">
              <span className="text-xs text-[#c7beab]">Tên hiển thị của bạn</span>
              <input
                type="text"
                value={name}
                maxLength={18}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Minh Anh"
                className="mt-1.5 w-full rounded-lg border border-[#e9c47b]/25 bg-[#0c101a] px-3.5 py-2.5 text-sm text-[#f6f0e4] placeholder:text-[#7c8594] focus:outline-none focus:border-[#e9c47b]"
              />
            </label>

            <button
              type="button"
              disabled={connecting}
              onClick={() => onCreateRoom(name)}
              className="w-full py-3 rounded-lg bg-[#e9c47b] text-[#151821] text-sm font-semibold hover:bg-[#f2d291] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {connecting ? 'Đang tạo phòng...' : 'Tạo phòng mới'}
            </button>

            <div className="flex items-center gap-3 py-1">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[11px] text-[#98a1b2]">hoặc nhập mã</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onJoinRoom(codeInput, name);
              }}
              className="flex gap-2.5"
            >
              <label className="sr-only" htmlFor="join-room-code">
                Mã phòng 4 ký tự
              </label>
              <input
                id="join-room-code"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(normalizeRoomCode(e.target.value))}
                placeholder="VD: AB9C"
                maxLength={4}
                className="flex-1 rounded-lg border border-[#e9c47b]/25 bg-[#0c101a] px-3.5 py-2.5 text-sm tracking-[0.2em] uppercase text-[#f6f0e4] placeholder:tracking-normal placeholder:text-[#7c8594] focus:outline-none focus:border-[#e9c47b] tabular-nums"
              />
              <button
                type="submit"
                disabled={connecting || codeInput.length !== 4}
                className="px-5 py-2.5 rounded-lg border border-[#e9c47b]/45 text-sm font-medium text-[#f6f0e4] hover:bg-[#e9c47b]/15 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
              >
                Vào phòng
              </button>
            </form>

            {error && (
              <p role="alert" className="text-xs text-[#f09b8c]">
                {error}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function LanternModal({
  onSubmit,
  onClose,
}: {
  onSubmit: (message: string, hue: number) => void;
  onClose: () => void;
}) {
  const [message, setMessage] = useState('');
  const [hue, setHue] = useState(36);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b12]/65">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="lantern-modal-title"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(message.trim() || 'Mãi bình yên bên nhau', hue);
        }}
        className="modal-enter w-full max-w-md rounded-xl border border-[#e9c47b]/30 p-6 md:p-7 text-[#f6f0e4] shadow-2xl"
        style={PANEL_STYLE}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="lantern-modal-title" className="font-display text-3xl font-semibold leading-tight">
              Thả Đèn Ước Nguyện
            </h2>
            <p className="mt-1 text-xs text-[#b5bcc8]">
              Viết một lời nhắn nhỏ để chiếc đèn bay lên bầu trời hoàng hôn.
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại thả đèn"
            onClick={onClose}
            className="w-8 h-8 rounded-md text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <label className="block mt-5">
          <span className="text-xs text-[#c7beab]">Lời ước của bạn</span>
          <textarea
            value={message}
            maxLength={80}
            rows={2}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Mãi bên nhau qua thật nhiều mùa hoàng hôn..."
            className="mt-1.5 w-full rounded-lg border border-[#e9c47b]/25 bg-[#0c101a] px-3.5 py-2.5 text-sm text-[#f6f0e4] placeholder:text-[#7c8594] focus:outline-none focus:border-[#e9c47b] resize-none"
          />
        </label>

        <div className="mt-4">
          <div className="text-xs text-[#c7beab] mb-2">Sắc đèn</div>
          <div className="flex items-center gap-3">
            {HUE_SWATCHES.map((s) => (
              <button
                key={s.hue}
                type="button"
                onClick={() => setHue(s.hue)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                  hue === s.hue
                    ? 'border-[#e9c47b] bg-[#e9c47b]/15 text-[#f6f0e4]'
                    : 'border-white/12 text-[#b5bcc8] hover:border-white/30'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: s.hex }}
                  aria-hidden="true"
                />
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg text-xs text-[#c7cdd8] hover:text-white cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-lg bg-[#e9c47b] text-[#151821] text-sm font-semibold hover:bg-[#f2d291] transition-colors cursor-pointer"
          >
            Thả đèn lên trời
          </button>
        </div>
      </form>
    </div>
  );
}

export function TelepathyModal({
  session,
  selfId,
  onlineCount,
  onSelectAnswer,
  onNextQuestion,
  onClose,
}: {
  session: TelepathySession;
  selfId: string;
  onlineCount: number;
  onSelectAnswer: (choiceIndex: number) => void;
  onNextQuestion: () => void;
  onClose: () => void;
}) {
  const question =
    TELEPATHY_QUESTIONS.find((q) => q.id === session.questionId) || TELEPATHY_QUESTIONS[0];
  const myAnswer = session.answers[selfId];
  const hasAnswered = typeof myAnswer === 'number';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b12]/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="telepathy-modal-title"
        className="modal-enter w-full max-w-md rounded-xl border border-[#e9c47b]/30 p-6 md:p-7 text-[#f6f0e4] shadow-2xl"
        style={PANEL_STYLE}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="telepathy-modal-title" className="font-display text-3xl font-semibold leading-tight">
              Thần Giao Cách Cảm
            </h2>
            <p className="mt-1 text-xs text-[#b5bcc8]">
              {onlineCount >= 2
                ? 'Cả hai cùng chọn bí mật, kết quả sẽ hiện đồng thời.'
                : 'Chọn một đáp án phản chiếu cảm xúc của bạn.'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại câu hỏi đôi"
            onClick={onClose}
            className="w-8 h-8 rounded-md text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <p className="mt-5 font-display text-2xl text-[#f6f0e4] leading-snug">
          {question.prompt}
        </p>

        <div className="mt-5 space-y-2.5">
          {question.options.map((opt, idx) => {
            const selected = myAnswer === idx;
            return (
              <button
                key={opt}
                type="button"
                disabled={hasAnswered}
                onClick={() => onSelectAnswer(idx)}
                className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#e9c47b] bg-[#e9c47b]/18 text-[#f6f0e4]'
                    : 'border-[#e9c47b]/22 bg-[#0d121e] text-[#e7e1d4] hover:border-[#e9c47b]/60 disabled:opacity-55'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {hasAnswered && !session.revealed && onlineCount >= 2 && (
          <p className="mt-4 text-xs text-[#e9c47b]">
            Đã khóa lựa chọn của bạn. Đang chờ người thương chọn...
          </p>
        )}

        {session.revealed && (
          <div className="mt-5 rounded-lg border border-[#e9c47b]/28 p-4 bg-[#0d121d]">
            <div className="text-sm font-semibold text-[#e9c47b]">
              {onlineCount >= 2
                ? session.matched
                  ? 'Cùng chung đáp án · +120 Đồng điệu'
                  : 'Mở ra điều bất ngờ · +50 Đồng điệu'
                : 'Đã ghi nhận khoảnh khắc · +40 Đồng điệu'}
            </div>
            <p className="mt-1 text-xs text-[#c7beab]">
              {session.matched ? question.matchNote : question.diffNote}
            </p>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          {session.revealed && (
            <button
              type="button"
              onClick={onNextQuestion}
              className="px-4 py-2.5 rounded-lg border border-[#e9c47b]/40 text-xs text-[#f6f0e4] hover:bg-[#e9c47b]/15 cursor-pointer"
            >
              Câu tiếp theo
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-[#e9c47b] text-[#151821] text-sm font-semibold hover:bg-[#f2d291] cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export function PauseModal({
  targetFps,
  liveFps,
  mobileMode,
  onToggleMobileMode,
  onSelectFps,
  onResume,
  onCycleMood,
  onRestart,
  onBackToTitle,
}: {
  targetFps: TargetFps;
  liveFps: number;
  mobileMode: boolean;
  onToggleMobileMode: () => void;
  onSelectFps: (fps: TargetFps) => void;
  onResume: () => void;
  onCycleMood: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b12]/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-modal-title"
        className="modal-enter w-full max-w-xs rounded-xl border border-[#e9c47b]/30 p-7 text-center text-[#f6f0e4] shadow-2xl"
        style={PANEL_STYLE}
      >
        <h2 id="pause-modal-title" className="font-display text-4xl font-semibold">
          Tạm Dừng
        </h2>

        <div className="mt-5 pt-4 border-t border-[#e9c47b]/18">
          <div className="flex items-center justify-between text-[11px] text-[#c7beab] mb-2">
            <span>Tần số khung hình</span>
            <span className="tabular-nums text-[#e9c47b]">{liveFps} fps</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {FPS_OPTIONS.map((fps) => (
              <button
                key={fps}
                type="button"
                onClick={() => onSelectFps(fps)}
                className={`py-2 rounded-md border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                  targetFps === fps
                    ? 'border-[#e9c47b] bg-[#e9c47b]/18 text-[#e9c47b]'
                    : 'border-[#e9c47b]/22 text-[#c7cdd8] hover:border-[#e9c47b]/55'
                }`}
              >
                {fps} Hz
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#e9c47b]/15 flex items-center justify-between gap-2">
          <span className="text-xs text-[#c7beab]">Chế độ điện thoại</span>
          <button
            type="button"
            onClick={onToggleMobileMode}
            className={`px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
              mobileMode
                ? 'border-[#79b897] bg-[#79b897]/20 text-[#a7d4b8]'
                : 'border-[#e9c47b]/25 text-[#c7cdd8]'
            }`}
          >
            {mobileMode ? 'Đang bật' : 'Đang tắt'}
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-lg bg-[#e9c47b] text-[#151821] text-sm font-semibold hover:bg-[#f2d291] cursor-pointer"
          >
            Tiếp tục
          </button>
          <button
            type="button"
            onClick={onCycleMood}
            className="w-full py-2.5 rounded-lg border border-[#e9c47b]/25 text-sm text-[#f6f0e4] hover:border-[#e9c47b]/60 cursor-pointer"
          >
            Đổi thời gian
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 rounded-lg border border-[#e9c47b]/25 text-sm text-[#f6f0e4] hover:border-[#e9c47b]/60 cursor-pointer"
          >
            Chơi lại từ đầu
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full py-2.5 rounded-lg text-xs text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer"
          >
            Về màn hình chính
          </button>
        </div>
      </div>
    </div>
  );
}

export function VictoryModal({
  harmonyScore,
  lanternsCount,
  gatesCount,
  totalGates,
  onRestart,
  onKeepExploring,
}: {
  harmonyScore: number;
  lanternsCount: number;
  gatesCount: number;
  totalGates: number;
  onRestart: () => void;
  onKeepExploring: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b12]/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="victory-modal-title"
        className="modal-enter w-full max-w-sm rounded-xl border border-[#e9c47b]/35 p-7 text-center text-[#f6f0e4] shadow-2xl"
        style={PANEL_STYLE}
      >
        <h2 id="victory-modal-title" className="font-display text-4xl font-semibold text-[#e9c47b]">
          Hành Trình Trọn Vẹn
        </h2>
        <p className="mt-2 text-xs text-[#c7beab]">
          Hai bạn đã thắp sáng đủ mọi cổng hoa đăng trên vịnh hoàng hôn.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3 border-y border-[#e9c47b]/20 py-4">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#b5bcc8]">Đồng điệu</div>
            <div className="mt-1 font-display text-3xl font-semibold tabular-nums">
              {Math.round(harmonyScore)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#b5bcc8]">Cổng sen</div>
            <div className="mt-1 font-display text-3xl font-semibold tabular-nums">
              {gatesCount}/{totalGates}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#b5bcc8]">Đèn ước</div>
            <div className="mt-1 font-display text-3xl font-semibold tabular-nums">
              {lanternsCount}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="w-full py-3 rounded-lg bg-[#e9c47b] text-[#151821] text-sm font-semibold hover:bg-[#f2d291] cursor-pointer"
          >
            Chơi lại vòng mới
          </button>
          <button
            type="button"
            onClick={onKeepExploring}
            className="w-full py-2.5 rounded-lg border border-[#e9c47b]/28 text-sm text-[#f6f0e4] hover:border-[#e9c47b]/60 cursor-pointer"
          >
            Tiếp tục dạo hồ
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChapterMessageCard({
  chapter,
  selectedChoice,
  onChoose,
  onClose,
}: {
  chapter: StoryChapter;
  selectedChoice: number | undefined;
  onChoose: (choiceIndex: number) => void;
  onClose: () => void;
}) {
  const chosen = typeof selectedChoice === 'number' ? chapter.choices[selectedChoice] : null;

  return (
    <aside
      role="status"
      aria-labelledby="chapter-msg-title"
      data-testid="chapter-message-card"
      className="modal-enter fixed left-3 md:left-6 top-20 md:top-24 z-30 w-[calc(100vw-1.5rem)] max-w-[336px] max-h-[62vh] overflow-y-auto rounded-xl border border-[#e9c47b]/35 p-4 md:p-5 text-[#f6f0e4] shadow-2xl"
      style={PANEL_STYLE}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-[0.16em] text-[#e9c47b]">
            {chapter.number} · {chapter.regionName}
          </div>
          <h2
            id="chapter-msg-title"
            data-testid="chapter-title"
            className="mt-0.5 font-display text-2xl font-semibold leading-tight"
          >
            {chapter.title}
          </h2>
        </div>
        <button
          type="button"
          aria-label="Đóng tin nhắn chương truyện"
          onClick={onClose}
          className="w-7 h-7 rounded-md text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center shrink-0"
        >
          ✕
        </button>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-[#e6dfd1]">
        {chapter.excerpt}
      </p>

      <blockquote className="mt-2.5 font-display italic text-[15px] leading-snug text-[#f2dfba]">
        {chapter.quote}
      </blockquote>

      <div className="mt-3.5 space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-[#b5bcc8]">
          {chosen ? 'Kỷ niệm đã chọn' : 'Chọn nhanh một kỷ niệm'}
        </div>
        {chapter.choices.map((opt, idx) => {
          const isSelected = selectedChoice === idx;
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => onChoose(idx)}
              className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#e9c47b] bg-[#e9c47b]/16 text-[#f6f0e4]'
                  : 'border-[#e9c47b]/22 bg-[#0d121e] text-[#dfd9cc] hover:border-[#e9c47b]/60'
              }`}
            >
              <div className="font-medium leading-snug">{opt.label}</div>
              {isSelected && (
                <div className="mt-1 text-[11px] text-[#d6ceb9] leading-relaxed">
                  {opt.response}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {chosen && (
        <div className="mt-3 px-3 py-2 rounded-lg border border-[#e9c47b]/30 bg-[#0d121d] text-[11px] flex items-center justify-between gap-2">
          <span className="text-[#c7beab]">Kỷ vật</span>
          <span className="text-[#e9c47b] font-medium truncate">{chosen.keepsake}</span>
        </div>
      )}

      <div className="mt-3.5 flex items-center justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 rounded-lg bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] transition-colors cursor-pointer"
        >
          {chosen ? 'Thu gọn' : 'Để sau rồi chọn'}
        </button>
      </div>
    </aside>
  );
}

export const ChapterModal = ChapterMessageCard;

export function JournalModal({
  completedGates,
  visitedCheckIns,
  boatPos,
  storyChoices,
  onSelectChapter,
  onClose,
}: {
  completedGates: string[];
  visitedCheckIns: string[];
  boatPos: { x: number; z: number };
  storyChoices: Record<string, number>;
  onSelectChapter: (chapterId: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'chapters' | 'checkins'>('chapters');
  const doneSet = new Set(completedGates);
  const visitedSet = new Set(visitedCheckIns);
  const unlockedCount = STORY_CHAPTERS.filter((ch) => doneSet.has(ch.gateId)).length;
  const keepsakeCount = STORY_CHAPTERS.filter((ch) => typeof storyChoices[ch.id] === 'number').length;
  const checkedInCount = CHECKIN_SPOTS.filter((s) => visitedSet.has(s.id)).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b12]/68">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="journal-modal-title"
        className="modal-enter w-full max-w-2xl max-h-[84vh] flex flex-col rounded-xl border border-[#e9c47b]/32 text-[#f6f0e4] shadow-2xl overflow-hidden"
        style={PANEL_STYLE}
      >
        <div className="px-6 pt-6 pb-3 border-b border-[#e9c47b]/18 flex flex-col gap-3 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="journal-modal-title" className="font-display text-3xl md:text-4xl font-semibold leading-tight">
                Nhật Ký Hải Trình
              </h2>
              <p className="mt-1 text-xs text-[#b5bcc8]">
                {unlockedCount}/{STORY_CHAPTERS.length} chương truyện · {keepsakeCount} kỷ vật · {checkedInCount}/{CHECKIN_SPOTS.length} điểm check-in.
              </p>
            </div>
            <button
              type="button"
              aria-label="Đóng nhật ký"
              onClick={onClose}
              className="w-8 h-8 rounded-md text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center"
            >
              ✕
            </button>
          </div>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setTab('chapters')}
              className={`pb-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'chapters'
                  ? 'text-[#e9c47b] border-b-2 border-[#e9c47b]'
                  : 'text-[#b5bcc8] hover:text-[#f6f0e4]'
              }`}
            >
              Chương truyện ({unlockedCount}/{STORY_CHAPTERS.length})
            </button>
            <button
              type="button"
              data-testid="journal-checkins-tab"
              onClick={() => setTab('checkins')}
              className={`pb-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'checkins'
                  ? 'text-[#f5b8c6] border-b-2 border-[#f5b8c6]'
                  : 'text-[#b5bcc8] hover:text-[#f6f0e4]'
              }`}
            >
              Check-in ({checkedInCount}/{CHECKIN_SPOTS.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2.5">
          {tab === 'chapters' ? (
            STORY_CHAPTERS.map((chapter) => {
              const unlocked = doneSet.has(chapter.gateId);
              const choiceIdx = storyChoices[chapter.id];
              const chosen = typeof choiceIdx === 'number' ? chapter.choices[choiceIdx] : null;
              return (
                <div
                  key={chapter.id}
                  className={`rounded-lg border px-4 py-3.5 transition-colors ${
                    unlocked
                      ? 'border-[#e9c47b]/30 bg-[#0e1320]'
                      : 'border-white/10 bg-[#0b0f18]/70 opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] uppercase tracking-wider text-[#e9c47b]/85">
                        {chapter.number} · {chapter.regionName}
                      </div>
                      <div className="mt-0.5 font-display text-xl font-semibold leading-snug">
                        {unlocked ? chapter.title : 'Cổng sen chưa thắp sáng'}
                      </div>
                    </div>
                    {unlocked && (
                      <button
                        type="button"
                        onClick={() => onSelectChapter(chapter.id)}
                        className="px-3 py-1.5 rounded-md border border-[#e9c47b]/35 text-xs text-[#f6f0e4] hover:bg-[#e9c47b]/15 transition-colors shrink-0 cursor-pointer"
                      >
                        Đọc lại
                      </button>
                    )}
                  </div>

                  {unlocked ? (
                    <div className="mt-2 space-y-1.5">
                      <p className="text-xs leading-relaxed text-[#d3ccbc] line-clamp-2">
                        {chapter.excerpt}
                      </p>
                      <div className="text-xs text-[#e9c47b]">
                        {chosen ? `Kỷ vật: ${chosen.keepsake}` : 'Chưa chọn kỷ niệm cho chương này'}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#8f98a8]">
                      Chèo thuyền tới vùng {chapter.regionName} theo la bàn góc phải để mở chương này.
                    </p>
                  )}
                </div>
              );
            })
          ) : (
            CHECKIN_SPOTS.map((spot) => {
              const visited = visitedSet.has(spot.id);
              const dist = Math.round(Math.hypot(boatPos.x - spot.x, boatPos.z - spot.z));
              return (
                <div
                  key={spot.id}
                  className={`rounded-lg border px-4 py-3.5 transition-colors ${
                    visited
                      ? 'border-[#79b897]/40 bg-[#0e151a]'
                      : 'border-[#f5b8c6]/22 bg-[#0d121d]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] uppercase tracking-wider text-[#f5b8c6]">
                        {spot.regionName} · {dist} m
                      </div>
                      <div className="mt-0.5 font-display text-xl font-semibold leading-snug text-[#f6f0e4]">
                        {spot.name}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 tabular-nums ${
                        visited ? 'text-[#79b897]' : 'text-[#e9c47b]'
                      }`}
                    >
                      {visited ? 'Đã check-in' : `+${spot.points}`}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#cfc8b8]">{spot.caption}</p>
                </div>
              );
            })
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#e9c47b]/18 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#e9c47b] text-[#151821] text-sm font-semibold hover:bg-[#f2d291] transition-colors cursor-pointer"
          >
            Đóng nhật ký
          </button>
        </div>
      </div>
    </div>
  );
}

const RARITY_LABEL: Record<FishCatchRecord['rarity'], string> = {
  common: 'Thường',
  rare: 'Hiếm',
  epic: 'Sử thi',
  legendary: 'Huyền thoại',
};

const RARITY_COLOR: Record<FishCatchRecord['rarity'], string> = {
  common: '#cbd5e1',
  rare: '#f2b880',
  epic: '#c59cf5',
  legendary: '#f5d26f',
};

function FishPortrait({
  src,
  alt,
  colorHex,
  className = '',
}: {
  src?: string;
  alt: string;
  colorHex: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`aspect-[4/3] overflow-hidden rounded-lg border border-[#e9c47b]/28 bg-[#0e1522] shrink-0 ${className}`}
      style={{
        background: `radial-gradient(circle at 35% 35%, ${colorHex}44, #0d1422 82%)`,
      }}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <svg width="28" height="20" viewBox="0 0 32 22" fill="none" aria-hidden="true">
            <path
              d="M23 11c-3.8 4.4-8.8 6.4-13.8 5.2-2.2-.5-4.3-2-6.2-5.2 1.9-3.2 4-4.7 6.2-5.2C14.2 4.6 19.2 6.6 23 11zm0 0l6-4.5v9L23 11z"
              fill={colorHex}
              fillOpacity="0.85"
            />
          </svg>
        </div>
      )}
    </div>
  );
}

export function FishingWidget({
  phase,
  regionName,
  lastCatch,
  catches,
  onCast,
  onReel,
  onReleaseFish,
  onClose,
}: {
  phase: 'idle' | 'casting' | 'waiting' | 'bite' | 'caught' | 'missed';
  regionName: string;
  lastCatch: FishCatchRecord | null;
  catches: FishCatchRecord[];
  onCast: () => void;
  onReel: () => void;
  onReleaseFish: (fishId: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'rod' | 'basket'>('rod');
  const discoveredCount = new Set(catches.map((c) => c.speciesId)).size;
  const bestCatch = catches.reduce<FishCatchRecord | null>(
    (best, cur) => (!best || cur.weightKg > best.weightKg ? cur : best),
    null,
  );
  const lastCatchDef = lastCatch
    ? FISH_SPECIES.find((s) => s.id === lastCatch.speciesId)
    : undefined;

  return (
    <div
      data-testid="fishing-widget"
      className="fixed bottom-28 left-1/2 -translate-x-1/2 z-30 w-[92vw] max-w-lg rounded-xl border border-[#e9c47b]/35 p-4 text-[#f6f0e4] shadow-2xl"
      style={PANEL_STYLE}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#e9c47b]/18">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setTab('rod')}
            className={`text-xs font-semibold pb-0.5 cursor-pointer ${
              tab === 'rod' ? 'text-[#e9c47b] border-b border-[#e9c47b]' : 'text-[#b5bcc8] hover:text-[#f6f0e4]'
            }`}
          >
            Câu cá · {regionName}
          </button>
          <button
            type="button"
            data-testid="fish-basket-tab"
            onClick={() => setTab('basket')}
            className={`text-xs font-semibold pb-0.5 cursor-pointer tabular-nums ${
              tab === 'basket' ? 'text-[#e9c47b] border-b border-[#e9c47b]' : 'text-[#b5bcc8] hover:text-[#f6f0e4]'
            }`}
          >
            Giỏ cá ({catches.length})
          </button>
        </div>
        <button
          type="button"
          aria-label="Đóng bảng câu cá"
          onClick={onClose}
          className="w-7 h-7 rounded text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center"
        >
          ✕
        </button>
      </div>

      {tab === 'basket' ? (
        <div className="mt-3 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] text-[#c7beab] px-0.5">
            <span className="tabular-nums">
              Bộ sưu tập: <strong className="text-[#e9c47b]">{discoveredCount}/{FISH_SPECIES.length}</strong> loài cá lãng mạn
            </span>
            {bestCatch && (
              <span className="tabular-nums">
                Kỷ lục: {bestCatch.weightKg.toFixed(2)} kg
              </span>
            )}
          </div>
          <div className="max-h-64 overflow-y-auto space-y-2 pr-0.5">
            {catches.length === 0 ? (
              <div className="space-y-2.5 pt-1">
                <p className="text-xs text-[#b5bcc8] text-center">
                  Giỏ cá còn trống. Hồ có {FISH_SPECIES.length} loài cá rực rỡ đang tung tăng bên dưới:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {FISH_SPECIES.map((sp) => (
                    <div
                      key={sp.id}
                      className="flex items-center gap-2 p-1.5 rounded-lg border border-white/10 bg-white/4"
                    >
                      <FishPortrait
                        src={sp.imageUrl}
                        alt={sp.name}
                        colorHex={sp.colorHex}
                        className="w-14"
                      />
                      <div className="min-w-0">
                        <div
                          className="text-[11px] font-semibold truncate"
                          style={{ color: RARITY_COLOR[sp.rarity] }}
                        >
                          {sp.name}
                        </div>
                        <div className="text-[10px] text-[#9aa3b2] truncate">
                          {RARITY_LABEL[sp.rarity]} · +{sp.points}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              catches.slice().reverse().map((fish) => {
                const def = FISH_SPECIES.find((s) => s.id === fish.speciesId);
                const swatch = fish.colorHex || def?.colorHex || RARITY_COLOR[fish.rarity];
                return (
                  <div
                    key={fish.id}
                    className="flex items-center justify-between gap-2.5 py-2 border-b border-white/10 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FishPortrait
                        src={def?.imageUrl}
                        alt={fish.speciesName}
                        colorHex={swatch}
                        className="w-16"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold truncate" style={{ color: RARITY_COLOR[fish.rarity] }}>
                          {fish.speciesName} · {fish.weightKg.toFixed(2)} kg
                        </div>
                        <div className="text-[#c7beab] mt-0.5 text-[11px] truncate">
                          {RARITY_LABEL[fish.rarity]} · {fish.regionName} · {fish.caughtBy}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[#e9c47b] font-semibold tabular-nums">+{fish.points}</span>
                      <button
                        type="button"
                        onClick={() => onReleaseFish(fish.id)}
                        className="px-2 py-0.5 rounded border border-[#79b897]/40 text-[10px] text-[#a7d4b8] hover:bg-[#79b897]/15 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Thả cầu may (+25)
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3">
          {phase === 'idle' && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-[#d6cec0] leading-relaxed">
                Thả câu giữa làn nước trong veo vùng {regionName} để ngắm cá lượn tới đớp mồi.
              </p>
              <button
                type="button"
                data-testid="fish-cast-btn"
                onClick={onCast}
                className="px-4 py-2 rounded-lg bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
              >
                Thả cần câu
              </button>
            </div>
          )}

          {(phase === 'casting' || phase === 'waiting') && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-[#e9c47b] leading-relaxed">
                {phase === 'casting'
                  ? 'Phao đang chạm mặt hồ...'
                  : 'Nhìn xuống mặt nước quanh phao — chú cá đang bơi lại gần để cắn câu!'}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-md border border-white/18 text-xs text-[#cbd5e1] hover:text-white cursor-pointer shrink-0"
              >
                Thu cần
              </button>
            </div>
          )}

          {phase === 'bite' && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs font-semibold text-[#ffd985]">
                Cá đang kéo phao chìm xuống! Giật cần ngay!
              </p>
              <button
                type="button"
                data-testid="fish-reel-btn"
                onClick={onReel}
                className="px-4 py-2 rounded-lg bg-[#f3cb6c] text-[#151821] text-xs font-bold hover:bg-[#fae094] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
              >
                Giật cần ngay! [Space]
              </button>
            </div>
          )}

          {phase === 'caught' && lastCatch && (
            <div className="flex flex-col sm:flex-row gap-3.5 items-start sm:items-center">
              <FishPortrait
                src={lastCatchDef?.imageUrl}
                alt={lastCatch.speciesName}
                colorHex={lastCatch.colorHex || lastCatchDef?.colorHex || '#e9c47b'}
                className="w-full sm:w-32"
              />
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <div className="font-display text-xl font-semibold" style={{ color: RARITY_COLOR[lastCatch.rarity] }}>
                    {lastCatch.speciesName}
                  </div>
                  <span className="text-xs text-[#e9c47b] tabular-nums">
                    {lastCatch.weightKg.toFixed(2)} kg · {RARITY_LABEL[lastCatch.rarity]} · +{lastCatch.points}
                  </span>
                </div>
                <p className="text-xs italic text-[#dfd7c8]">“{lastCatch.quote}”</p>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onCast}
                    className="px-4 py-1.5 rounded-lg bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] cursor-pointer"
                  >
                    Thả tiếp lần nữa
                  </button>
                </div>
              </div>
            </div>
          )}

          {phase === 'missed' && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-[#f09b8c]">
                Chậm một nhịp rồi — chú cá vừa lặn sâu biến mất!
              </p>
              <button
                type="button"
                onClick={onCast}
                className="px-4 py-1.5 rounded-lg bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] cursor-pointer shrink-0"
              >
                Thả lại
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ActivityGlyph({ id }: { id: CoupleActivityKind }) {
  if (id === 'hold_hands') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9c47b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 21s-7.2-4.6-9.4-9C.9 8.5 3.1 4.8 6.8 4.8c2 0 3.7 1.1 5.2 2.9 1.5-1.8 3.2-2.9 5.2-2.9 3.7 0 5.9 3.7 4.2 7.2-2.2 4.4-9.4 9-9.4 9z" />
      </svg>
    );
  }
  if (id === 'tea_toast') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9c47b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 11h12v4a6 6 0 0 1-12 0v-4z" />
        <path d="M16 12h2.5a2.5 2.5 0 0 1 0 5H16" />
        <path d="M7 4c0 1.5 1.5 1.5 1.5 3M11.5 4c0 1.5 1.5 1.5 1.5 3" />
      </svg>
    );
  }
  if (id === 'cook_meal') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9c47b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 11h16v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-4z" />
        <path d="M2 12h2M20 12h2" />
        <path d="M8.5 5c0 1.5 1.5 1.5 1.5 3M13.5 4.5c0 1.5 1.5 1.5 1.5 3" />
      </svg>
    );
  }
  if (id === 'nap_together') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9c47b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
        <path d="M15 5l1 2.2L18.2 8 16 8.8 15 11l-1-2.2L11.8 8 14 7.2 15 5z" />
      </svg>
    );
  }
  if (id === 'polaroid') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9c47b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 8h4l2-3h4l2 3h4v11H4V8z" />
        <circle cx="12" cy="13.5" r="3.5" />
      </svg>
    );
  }
  if (id === 'stargaze') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9c47b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l2.2 5.4L20 10.5l-5.8 2.1L12 18l-2.2-5.4L4 10.5l5.8-2.1L12 3z" />
        <path d="M4 20l5-5" />
      </svg>
    );
  }
  if (id === 'scatter_petals') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f5b8c6" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 4c3 2.5 5 5.5 3 9-1.5 2.5-4.5 2.5-6 0-2-3.5 0-6.5 3-9z" />
        <path d="M5 14c2.5 0 4 1.5 4 4-2.5 0-4-1.5-4-4zM19 13c-2.5 0-4 1.5-4 4 2.5 0 4-1.5 4-4z" />
      </svg>
    );
  }
  if (id === 'light_fireworks') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9c47b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v4M12 14v4M4 10h4M16 10h4M6.3 4.3l2.8 2.8M14.9 12.9l2.8 2.8M17.7 4.3l-2.8 2.8M9.1 12.9l-2.8 2.8" />
        <circle cx="12" cy="10" r="1.5" fill="#e9c47b" />
      </svg>
    );
  }
  if (id === 'ring_chime') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9c47b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    );
  }
  if (id === 'feed_fish') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a7d4b8" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 12c-2.8 3.2-6.5 4.6-10 3.6-1.6-.4-3.1-1.4-4.5-3.6 1.4-2.2 2.9-3.2 4.5-3.6C10.5 7.4 14.2 8.8 17 12zm0 0l4.5-3.2v6.4L17 12z" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9c47b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  );
}

export function ActivitiesModal({
  onTrigger,
  onClose,
}: {
  onTrigger: (kind: CoupleActivityKind) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b12]/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="activities-modal-title"
        className="modal-enter w-full max-w-lg max-h-[84vh] overflow-y-auto rounded-xl border border-[#e9c47b]/32 p-6 md:p-7 text-[#f6f0e4] shadow-2xl"
        style={PANEL_STYLE}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="activities-modal-title" className="font-display text-3xl md:text-4xl font-semibold leading-tight">
              Hoạt Động Cặp Đôi
            </h2>
            <p className="mt-1 text-xs text-[#b5bcc8]">
              Chọn một khoảnh khắc nhỏ lãng mạn để cùng tận hưởng trên mặt hồ.
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại hoạt động"
            onClick={onClose}
            className="w-8 h-8 rounded-md text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5">
          {COUPLE_ACTIVITIES.map((act) => (
            <button
              key={act.id}
              type="button"
              data-testid={`activity-${act.id}`}
              onClick={() => onTrigger(act.id)}
              className="w-full text-left px-4 py-3.5 rounded-lg border border-[#e9c47b]/24 bg-[#0d121e] hover:border-[#e9c47b]/70 hover:bg-[#e9c47b]/10 transition-colors cursor-pointer flex items-center gap-3.5"
            >
              <div className="w-10 h-10 rounded-lg border border-[#e9c47b]/25 flex items-center justify-center shrink-0">
                <ActivityGlyph id={act.id} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-[#f6f0e4]">{act.title}</div>
                <div className="text-xs text-[#b9c1cf] mt-0.5">{act.subtitle}</div>
              </div>
              <span className="text-xs font-semibold text-[#e9c47b] tabular-nums shrink-0">
                +{act.points}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CookingModal({
  catches,
  onCook,
  onClose,
}: {
  catches: FishCatchRecord[];
  onCook: (recipe: BoatRecipeDef, fishId?: string) => void;
  onClose: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(BOAT_RECIPES[0].id);
  const [selectedFishId, setSelectedFishId] = useState<string>(() => catches[0]?.id ?? '');

  const recipe = BOAT_RECIPES.find((r) => r.id === selectedId) ?? BOAT_RECIPES[0];
  const activeFishId = recipe.usesFish && catches.some((c) => c.id === selectedFishId)
    ? selectedFishId
    : undefined;
  const totalPoints = recipe.points + (activeFishId ? 30 : 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b12]/68">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cooking-modal-title"
        className="modal-enter w-full max-w-lg max-h-[86vh] overflow-y-auto rounded-xl border border-[#e9c47b]/35 p-6 text-[#f6f0e4] shadow-2xl"
        style={PANEL_STYLE}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="cooking-modal-title" className="font-display text-3xl font-semibold leading-tight">
              Bếp Ấm Mạn Thuyền
            </h2>
            <p className="mt-1 text-xs text-[#b5bcc8]">
              Nhóm than hồng bên nồi đồng nhỏ, nấu bữa tối thơm lừng giữa tiếng sóng vỗ dịu êm.
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng bếp thuyền"
            onClick={onClose}
            className="w-8 h-8 rounded-md text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5">
          {BOAT_RECIPES.map((item) => {
            const active = item.id === recipe.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`recipe-${item.id}`}
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left px-4 py-3 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#e9c47b] bg-[#e9c47b]/14'
                    : 'border-[#e9c47b]/22 bg-[#0d121e] hover:border-[#e9c47b]/55'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="font-medium text-sm text-[#f6f0e4]">{item.name}</div>
                  <span className="text-xs font-semibold text-[#e9c47b] tabular-nums shrink-0">
                    +{item.points} Đồng điệu
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#b9c1cf]">{item.description}</p>
                <p className="mt-1 text-[11px] text-[#f2b880]">
                  {item.usesFish ? 'Ngon hơn khi dùng kèm cá vừa câu (+30 Đồng điệu)' : 'Có sẵn nguyên liệu thảo mộc trên thuyền'}
                </p>
              </button>
            );
          })}
        </div>

        {recipe.usesFish && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between text-xs text-[#e9c47b] mb-2">
              <span>Thêm cá vừa câu để tăng hương vị (+30 Đồng điệu)</span>
            </div>
            {catches.length === 0 ? (
              <p className="text-xs text-[#9aa3b2]">
                Giỏ cá hiện chưa có cá — bếp vẫn nấu theo công thức thảo mộc sẵn trên thuyền.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedFishId('')}
                  className={`px-2.5 py-1.5 rounded-md border text-xs cursor-pointer ${
                    !activeFishId
                      ? 'border-[#e9c47b] bg-[#e9c47b]/18 text-[#f6f0e4]'
                      : 'border-white/15 text-[#b5bcc8]'
                  }`}
                >
                  Nấu không dùng cá giỏ
                </button>
                {catches.slice(-4).reverse().map((fish) => {
                  const chosen = activeFishId === fish.id;
                  return (
                    <button
                      key={fish.id}
                      type="button"
                      onClick={() => setSelectedFishId(fish.id)}
                      className={`px-2.5 py-1.5 rounded-md border text-xs cursor-pointer ${
                        chosen
                          ? 'border-[#e9c47b] bg-[#e9c47b]/20 text-[#e9c47b]'
                          : 'border-white/15 text-[#d6cec0] hover:border-[#e9c47b]/45'
                      }`}
                    >
                      {fish.speciesName} ({fish.weightKg.toFixed(1)}kg)
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3 pt-4 border-t border-white/10">
          <div className="text-xs italic text-[#dfd7c8] truncate">“{recipe.aromaNote}”</div>
          <button
            type="button"
            data-testid="cook-confirm-btn"
            onClick={() => onCook(recipe, activeFishId)}
            className="px-4 py-2 rounded-lg bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
          >
            Nhóm bếp nấu ngay (+{totalPoints})
          </button>
        </div>
      </div>
    </div>
  );
}

export function PolaroidModal({
  imageUrl,
  coupleLabel,
  regionName,
  onClose,
}: {
  imageUrl: string;
  coupleLabel: string;
  regionName: string;
  onClose: () => void;
}) {
  const dateStr = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b12]/72">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="polaroid-title"
        className="modal-enter w-full max-w-md rounded-md bg-[#f6f0e4] p-4 pb-6 text-[#1a1f2b] shadow-2xl"
      >
        <div className="aspect-[16/10] w-full overflow-hidden rounded-sm bg-[#161c28]">
          {imageUrl ? (
            <img src={imageUrl} alt="Ảnh kỷ niệm trên hồ hoàng hôn" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-[#c7beab]">
              Không thể chụp khung hình
            </div>
          )}
        </div>
        <div className="mt-4 px-1 flex items-end justify-between gap-3">
          <div>
            <h2 id="polaroid-title" className="font-display text-2xl font-semibold text-[#1a1f2b]">
              {coupleLabel}
            </h2>
            <p className="text-xs text-[#596070]">
              {regionName} · {dateStr}
            </p>
          </div>
          <span className="font-display italic text-sm text-[#8a6a3d]">Hoàng Hôn Đôi</span>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          {imageUrl && (
            <a
              href={imageUrl}
              download={`hoang-hon-doi-${Date.now()}.jpg`}
              className="px-4 py-2 rounded-md bg-[#1a1f2b] text-[#f6f0e4] text-xs font-semibold hover:bg-[#2c3446] transition-colors"
            >
              Tải ảnh về máy
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md border border-[#1a1f2b]/25 text-xs font-medium text-[#1a1f2b] hover:bg-[#1a1f2b]/8 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChatDrawer({
  messages,
  selfId,
  partnerConnected,
  onSend,
  onClose,
}: {
  messages: ChatMessage[];
  selfId: string;
  partnerConnected: boolean;
  onSend: (text: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  const submit = () => {
    const clean = draft.trim();
    if (!clean) return;
    onSend(clean);
    setDraft('');
  };

  return (
    <div
      data-testid="chat-drawer"
      className="fixed bottom-28 left-4 md:left-6 z-30 w-[90vw] max-w-[348px] flex flex-col rounded-xl border border-[#f5b8c6]/35 text-[#f6f0e4] shadow-2xl overflow-hidden"
      style={PANEL_STYLE}
    >
      <div className="px-4 py-2.5 border-b border-[#e9c47b]/18 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold leading-tight text-[#f6f0e4]">
            Trò Chuyện Đôi
          </h2>
          <div className="text-[10px] text-[#c7beab]">
            {partnerConnected ? 'Trực tiếp cùng người thương' : 'Sổ tay gửi lời thương'}
          </div>
        </div>
        <button
          type="button"
          aria-label="Đóng khung trò chuyện"
          onClick={onClose}
          className="w-7 h-7 rounded text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center"
        >
          ✕
        </button>
      </div>

      <div ref={scrollRef} className="max-h-48 min-h-[112px] overflow-y-auto px-3.5 py-2.5 space-y-2">
        {messages.length === 0 ? (
          <p className="text-xs text-[#9aa3b2] py-5 text-center leading-relaxed">
            Gửi một lời nhắn nhỏ hoặc chọn nhanh câu thương bên dưới nhé.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === selfId;
            const time = new Date(m.createdAt).toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <div
                key={m.id}
                className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
              >
                <div className="text-[10px] text-[#b5bcc8] mb-0.5 px-1">
                  <span className={mine ? 'text-[#e9c47b]' : 'text-[#f5b8c6]'}>{m.senderName}</span>
                  <span className="ml-1.5 tabular-nums opacity-75">{time}</span>
                </div>
                <div
                  className={`max-w-[88%] px-3 py-1.5 rounded-lg text-xs leading-relaxed break-words ${
                    mine
                      ? 'bg-[#e9c47b]/20 border border-[#e9c47b]/35 text-[#f6f0e4]'
                      : 'bg-[#f5b8c6]/14 border border-[#f5b8c6]/30 text-[#f6f0e4]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="px-3 pt-1.5 pb-2 border-t border-white/10 flex flex-wrap gap-1.5">
        {QUICK_CHAT_PHRASES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => onSend(phrase)}
            className="px-2 py-1 rounded bg-white/6 hover:bg-[#f5b8c6]/18 border border-white/10 hover:border-[#f5b8c6]/45 text-[10px] text-[#e7e1d4] transition-colors cursor-pointer"
          >
            {phrase}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="px-3 pb-3 pt-1 flex items-center gap-2"
      >
        <input
          type="text"
          data-testid="chat-input"
          value={draft}
          maxLength={160}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Nhắn gì đó ngọt ngào..."
          className="flex-1 rounded-md border border-[#e9c47b]/25 bg-[#0c101a] px-3 py-2 text-xs text-[#f6f0e4] placeholder:text-[#7c8594] focus:outline-none focus:border-[#f5b8c6]"
        />
        <button
          type="submit"
          data-testid="chat-send-btn"
          className="px-3.5 py-2 rounded-md bg-[#f5b8c6] text-[#171822] text-xs font-semibold hover:bg-[#fad0da] transition-colors cursor-pointer shrink-0"
        >
          Gửi
        </button>
      </form>
    </div>
  );
}

const HUB_TABS: Array<{ id: HubTab; label: string }> = [
  { id: 'activities', label: 'Hoạt động & Chuyến đi' },
  { id: 'creatures', label: `Sinh vật (${LOVE_CREATURES.length})` },
  { id: 'npcs', label: 'Cư dân (5)' },
  { id: 'customize', label: 'Nhân vật & Game' },
  { id: 'cooking', label: 'Bếp thuyền' },
  { id: 'fishing', label: 'Câu cá' },
  { id: 'locations', label: 'Địa điểm (50)' },
  { id: 'journal', label: 'Nhật ký' },
];

const HABITAT_LABEL: Record<CreatureHabitat | 'all', string> = {
  all: 'Tất cả (30)',
  land: 'Trên cạn (10)',
  water: 'Dưới nước (10)',
  sky: 'Trên trời (10)',
};

export function NpcDialogueCard({
  npcId,
  npcState,
  lastReply,
  onTalk,
  onGift,
  onCoop,
  onInvite,
  onRespondRomance,
  onClose,
}: {
  npcId: string;
  npcState: NpcState;
  lastReply: string | null;
  onTalk: (npcId: string) => void;
  onGift: (npcId: string, giftId: string) => void;
  onCoop: (npcId: string) => void;
  onInvite: (npcId: string) => void;
  onRespondRomance: (npcId: string, accept: boolean) => void;
  onClose: () => void;
}) {
  const npc = LAKE_NPCS.find((n) => n.id === npcId);
  const [selectedGift, setSelectedGift] = useState(GIFT_ITEMS[0].id);
  if (!npc) return null;

  return (
    <aside
      data-testid="npc-dialogue-card"
      className="fixed left-3 md:left-6 top-28 z-30 w-[92vw] max-w-[390px] rounded-xl border border-[#e9c47b]/40 p-4 text-[#f6f0e4] shadow-2xl"
      style={PANEL_STYLE}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-[#e9c47b]">{npc.roleTitle}</div>
          <h3 className="font-display text-2xl font-semibold leading-tight">{npc.name}</h3>
        </div>
        <button
          type="button"
          aria-label="Đóng hội thoại NPC"
          onClick={onClose}
          className="w-7 h-7 rounded-md text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center"
        >
          ✕
        </button>
      </div>

      <p className="mt-2 text-xs text-[#cfc8b8] leading-relaxed">
        {lastReply ?? npc.greetings[0]}
      </p>

      <div className="mt-3 rounded-lg border border-white/10 bg-[#0d121d] p-2.5 space-y-1.5 text-[11px]">
        <div className="flex items-center justify-between text-[#e9c47b]">
          <span>Thân thiết: {npcState.affinity}/100</span>
          <span>Ước mơ: {npcState.goalProgress}%</span>
        </div>
        <div className="text-[#b5bcc8]">{npc.dream}</div>
        {npcState.memories.length > 0 && (
          <div className="text-[10px] text-[#a7d4b8]">
            Ký ức: {npcState.memories.join(' · ')}
          </div>
        )}
      </div>

      {npcState.pendingPrompt && (
        <div className="mt-3 rounded-lg border border-[#f5b8c6]/50 bg-[#231624] p-3 space-y-2">
          <p className="text-xs text-[#f5b8c6] font-medium">
            {npc.name} khẽ mỉm cười xin bạn một{' '}
            {npcState.pendingPrompt === 'kiss' ? 'nụ hôn gió dịu dàng' : 'cái ôm ấm áp'}.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="npc-romance-accept"
              onClick={() => onRespondRomance(npc.id, true)}
              className="flex-1 py-1.5 rounded-md bg-[#f5b8c6] text-[#171822] text-xs font-semibold hover:bg-[#fad0da] cursor-pointer"
            >
              Đồng ý (+Thân thiết)
            </button>
            <button
              type="button"
              data-testid="npc-romance-decline"
              onClick={() => onRespondRomance(npc.id, false)}
              className="flex-1 py-1.5 rounded-md border border-white/20 text-xs text-[#dfd7c8] hover:border-[#e9c47b] cursor-pointer"
            >
              Từ chối lịch sự (0 trừ điểm)
            </button>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onTalk(npc.id)}
          className="px-3 py-1.5 rounded-md bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] cursor-pointer"
        >
          Trò chuyện
        </button>
        {!npcState.coopCompleted && (
          <button
            type="button"
            onClick={() => onCoop(npc.id)}
            className="px-3 py-1.5 rounded-md border border-[#79b897]/50 text-[#a7d4b8] text-xs font-medium hover:bg-[#79b897]/15 cursor-pointer"
          >
            Làm việc nhóm (+{npc.coopReward})
          </button>
        )}
        <button
          type="button"
          onClick={() => onInvite(npc.id)}
          className="px-3 py-1.5 rounded-md border border-white/18 text-[#f6f0e4] text-xs hover:border-[#e9c47b] cursor-pointer"
        >
          {npcState.invited ? 'Đã mời dự tiệc' : 'Mời lên thuyền'}
        </button>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        <select
          value={selectedGift}
          onChange={(e) => setSelectedGift(e.target.value)}
          className="flex-1 rounded-md border border-white/15 bg-[#0c101a] px-2 py-1.5 text-[11px] text-[#f6f0e4]"
          aria-label="Chọn quà tặng cư dân"
        >
          {GIFT_ITEMS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onGift(npc.id, selectedGift)}
          className="px-3 py-1.5 rounded-md border border-[#e9c47b]/40 text-xs text-[#e9c47b] hover:bg-[#e9c47b]/15 cursor-pointer shrink-0"
        >
          Tặng quà
        </button>
      </div>
    </aside>
  );
}

export function UnifiedHubBox({
  activeTab,
  onChangeTab,
  boatPos,
  regionName,
  completedGates,
  visitedCheckIns,
  storyChoices,
  isSleeping,
  fishingPhase,
  lastCatch,
  catches,
  roomCode,
  seasonId,
  traversalMode,
  avatarCustom,
  joystickSettings,
  creatureBonds,
  npcStates,
  activeTripId,
  slalomActive,
  duoFishingActive,
  focusedCreatureId,
  focusedNpcId,
  onTriggerActivity,
  onCook,
  onCast,
  onReel,
  onCloseFishing,
  onReleaseFish,
  onCheckIn,
  onNavigateToSpot,
  onSelectChapter,
  onOpenLantern,
  onOpenTelepathy,
  onOpenRoom,
  onSelectSeason,
  onSelectTrip,
  onTraversalAction,
  onMicroExpression,
  onInteractCreature,
  onToggleCompanion,
  onTalkNpc,
  onGiftNpc,
  onCoopNpc,
  onInviteNpc,
  onRespondNpcRomance,
  onChangeAvatar,
  onChangeJoystick,
  onResetJoystick,
  onStartMinigame,
  onClose,
}: {
  activeTab: HubTab;
  onChangeTab: (tab: HubTab) => void;
  boatPos: { x: number; z: number };
  regionName: string;
  completedGates: string[];
  visitedCheckIns: string[];
  storyChoices: Record<string, number>;
  isSleeping: boolean;
  fishingPhase: 'idle' | 'casting' | 'waiting' | 'bite' | 'caught' | 'missed';
  lastCatch: FishCatchRecord | null;
  catches: FishCatchRecord[];
  roomCode: string | null;
  seasonId: SeasonId;
  traversalMode: TraversalMode;
  avatarCustom: AvatarCustomization;
  joystickSettings: JoystickSettings;
  creatureBonds: Record<string, CreatureBondState>;
  npcStates: Record<string, NpcState>;
  activeTripId: RomanticTripId | null;
  slalomActive: boolean;
  duoFishingActive: boolean;
  focusedCreatureId?: string | null;
  focusedNpcId?: string | null;
  onTriggerActivity: (kind: CoupleActivityKind) => void;
  onCook: (recipe: BoatRecipeDef, fishId?: string) => void;
  onCast: () => void;
  onReel: () => void;
  onCloseFishing: () => void;
  onReleaseFish: (fishId: string) => void;
  onCheckIn: (spotId: string) => void;
  onNavigateToSpot: (spot: CheckInSpot) => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenLantern: () => void;
  onOpenTelepathy: () => void;
  onOpenRoom: () => void;
  onSelectSeason: (season: SeasonId) => void;
  onSelectTrip: (tripId: RomanticTripId) => void;
  onTraversalAction: (target: 'board' | 'disembark' | 'swim' | 'dive' | 'surface' | 'toggle') => void;
  onMicroExpression: (kind: 'yawn' | 'stretch' | 'blush') => void;
  onInteractCreature: (creatureId: string, action: 'pet' | 'feed', giftId?: string) => void;
  onToggleCompanion: (creatureId: string) => void;
  onTalkNpc: (npcId: string) => void;
  onGiftNpc: (npcId: string, giftId: string) => void;
  onCoopNpc: (npcId: string) => void;
  onInviteNpc: (npcId: string) => void;
  onRespondNpcRomance: (npcId: string, accept: boolean) => void;
  onChangeAvatar: (next: AvatarCustomization) => void;
  onChangeJoystick: (next: JoystickSettings) => void;
  onResetJoystick: () => void;
  onStartMinigame: (id: MinigameId) => void;
  onClose: () => void;
}) {
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(BOAT_RECIPES[0].id);
  const [selectedFishId, setSelectedFishId] = useState<string>(() => catches[0]?.id ?? '');
  const [fishSubTab, setFishSubTab] = useState<'rod' | 'basket'>('rod');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [habitatFilter, setHabitatFilter] = useState<CreatureHabitat | 'all'>('all');
  const [selectedGiftId, setSelectedGiftId] = useState<string>(GIFT_ITEMS[0].id);

  const recipe = BOAT_RECIPES.find((r) => r.id === selectedRecipeId) ?? BOAT_RECIPES[0];
  const activeFishId =
    recipe.usesFish && catches.some((c) => c.id === selectedFishId) ? selectedFishId : undefined;
  const cookPoints = recipe.points + (activeFishId ? 30 : 0);

  const visitedSet = new Set(visitedCheckIns);
  const doneSet = new Set(completedGates);
  const discoveredCount = new Set(catches.map((c) => c.speciesId)).size;
  const lastCatchDef = lastCatch ? FISH_SPECIES.find((s) => s.id === lastCatch.speciesId) : undefined;
  const unlockedCount = STORY_CHAPTERS.filter((ch) => doneSet.has(ch.gateId)).length;
  const checkedInCount = CHECKIN_SPOTS.filter((s) => visitedSet.has(s.id)).length;
  const bondedCount = Object.values(creatureBonds).filter((b) => b.unlockedAnim).length;

  const filteredCreatures = LOVE_CREATURES.filter(
    (c) => habitatFilter === 'all' || c.habitat === habitatFilter,
  ).sort((a, b) => {
    if (a.id === focusedCreatureId) return -1;
    if (b.id === focusedCreatureId) return 1;
    const da = Math.hypot(boatPos.x - a.x, boatPos.z - a.z);
    const db = Math.hypot(boatPos.x - b.x, boatPos.z - b.z);
    return da - db;
  });

  const filteredSpots = CHECKIN_SPOTS.map((spot) => ({
    spot,
    dist: Math.round(Math.hypot(boatPos.x - spot.x, boatPos.z - spot.z)),
    visited: visitedSet.has(spot.id),
  }))
    .filter(({ spot }) => {
      if (regionFilter !== 'all' && spot.regionId !== regionFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        spot.name.toLowerCase().includes(q) ||
        spot.regionName.toLowerCase().includes(q) ||
        spot.caption.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.dist - b.dist);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-[#070b12]/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="unified-hub-title"
        data-testid="unified-hub-box"
        className="modal-enter w-full max-w-2xl max-h-[86vh] flex flex-col rounded-xl border border-[#e9c47b]/35 text-[#f6f0e4] shadow-2xl overflow-hidden"
        style={PANEL_STYLE}
      >
        <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-2.5 border-b border-[#e9c47b]/18 flex flex-col gap-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="unified-hub-title" className="font-display text-2xl sm:text-3xl font-semibold leading-tight">
                Hộp Trải Nghiệm Thuyền Đôi
              </h2>
              <p className="mt-0.5 text-[11px] text-[#b5bcc8] truncate">
                {regionName} · {checkedInCount}/{CHECKIN_SPOTS.length} điểm check-in · {unlockedCount}/{STORY_CHAPTERS.length} chương truyện
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenRoom}
                className="px-2.5 py-1.5 rounded-md border border-[#e9c47b]/35 text-[11px] font-medium text-[#e9c47b] hover:bg-[#e9c47b]/14 cursor-pointer whitespace-nowrap"
              >
                {roomCode ? `Phòng ${roomCode}` : 'Mời đôi'}
              </button>
              <button
                type="button"
                aria-label="Đóng hộp trải nghiệm"
                onClick={onClose}
                className="w-8 h-8 rounded-md text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {HUB_TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`hub-tab-${t.id}`}
                  onClick={() => onChangeTab(t.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#e9c47b] text-[#151821]'
                      : 'border border-white/12 text-[#c7cdd8] hover:border-[#e9c47b]/45 hover:text-[#f6f0e4]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          {activeTab === 'activities' && (
            <div className="space-y-4">
              {/* Seasonal Festivals & Quick Traversal & Micro-expressions */}
              <div className="rounded-lg border border-white/10 bg-[#0d121d] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#e9c47b]">Lễ hội theo mùa</span>
                  <div className="flex flex-wrap gap-1.5">
                    {SEASON_FESTIVALS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onSelectSeason(s.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                          seasonId === s.id
                            ? 'bg-[#e9c47b] text-[#151821] font-semibold'
                            : 'border border-white/15 text-[#c7cdd8] hover:border-[#e9c47b]/50'
                        }`}
                      >
                        {s.name}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-[#b9c1cf]">
                  {SEASON_FESTIVALS.find((s) => s.id === seasonId)?.festivalTitle} —{' '}
                  {SEASON_FESTIVALS.find((s) => s.id === seasonId)?.description}
                </p>

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#a7d4b8] mr-1">Di chuyển:</span>
                    <button
                      type="button"
                      onClick={() => {
                        onTraversalAction(traversalMode === 'boat' ? 'disembark' : 'board');
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded border border-[#79b897]/40 text-[11px] text-[#a7d4b8] hover:bg-[#79b897]/15 cursor-pointer"
                    >
                      {traversalMode === 'boat' ? 'Lên đảo / Xuống bơi' : 'Quay lại thuyền'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onTraversalAction(traversalMode === 'dive' ? 'surface' : 'dive');
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded border border-[#84c5e8]/40 text-[11px] text-[#9ed8f5] hover:bg-[#84c5e8]/15 cursor-pointer"
                    >
                      {traversalMode === 'dive' ? 'Nổi lên mặt nước' : 'Lặn ngắm đáy hồ'}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onMicroExpression('yawn')}
                      className="px-2 py-1 rounded border border-white/15 text-[11px] text-[#dfd7c8] hover:border-[#e9c47b] cursor-pointer"
                    >
                      Ngáp ngủ
                    </button>
                    <button
                      type="button"
                      onClick={() => onMicroExpression('stretch')}
                      className="px-2 py-1 rounded border border-white/15 text-[11px] text-[#dfd7c8] hover:border-[#e9c47b] cursor-pointer"
                    >
                      Vươn vai
                    </button>
                    <button
                      type="button"
                      onClick={() => onMicroExpression('blush')}
                      className="px-2 py-1 rounded border border-[#f5b8c6]/35 text-[11px] text-[#f5b8c6] hover:border-[#f5b8c6] cursor-pointer"
                    >
                      Đỏ mặt
                    </button>
                  </div>
                </div>
              </div>

              {/* Romantic Boat Trips */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#f5b8c6]">
                  Chuyến Thuyền Đôi Đến Đảo Lãng Mạn
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ROMANTIC_TRIPS.map((trip) => {
                    const active = activeTripId === trip.id;
                    return (
                      <div
                        key={trip.id}
                        className={`rounded-lg border p-3 space-y-2 ${
                          active ? 'border-[#79b897] bg-[#101c1c]' : 'border-[#e9c47b]/25 bg-[#0d121d]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-medium text-xs sm:text-sm text-[#f6f0e4]">
                            {trip.title}
                          </div>
                          <span className="text-[11px] font-semibold text-[#e9c47b] tabular-nums">
                            +{trip.rewardPoints}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#b9c1cf] leading-relaxed">{trip.subtitle}</p>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            data-testid={`trip-${trip.id}`}
                            onClick={() => {
                              onSelectTrip(trip.id);
                              onClose();
                            }}
                            className="px-2.5 py-1.5 rounded-md bg-[#e9c47b] text-[#151821] text-[11px] font-semibold hover:bg-[#f2d291] cursor-pointer"
                          >
                            {active ? 'Đang hải trình' : 'Khởi hành'}
                          </button>
                          {trip.exclusiveInteractions.map((ex) => (
                            <button
                              key={ex.id + ex.label}
                              type="button"
                              onClick={() => onTriggerActivity(ex.id)}
                              className="px-2 py-1 rounded border border-[#f5b8c6]/35 text-[10px] text-[#f5b8c6] hover:bg-[#f5b8c6]/15 cursor-pointer"
                            >
                              {ex.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <span className="text-xs text-[#c7beab]">
                  12 Hoạt động lãng mạn trên thuyền đôi:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenLantern}
                    className="px-2.5 py-1 rounded-md border border-[#e9c47b]/35 text-[11px] text-[#e9c47b] hover:bg-[#e9c47b]/15 cursor-pointer"
                  >
                    Thả đèn ước nguyện
                  </button>
                  <button
                    type="button"
                    onClick={onOpenTelepathy}
                    className="px-2.5 py-1 rounded-md border border-[#f5b8c6]/35 text-[11px] text-[#f5b8c6] hover:bg-[#f5b8c6]/15 cursor-pointer"
                  >
                    Câu hỏi đôi
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {COUPLE_ACTIVITIES.map((act) => {
                  const isNap = act.id === 'nap_together';
                  return (
                    <button
                      key={act.id}
                      type="button"
                      data-testid={`activity-${act.id}`}
                      onClick={() => onTriggerActivity(act.id)}
                      className={`w-full text-left px-3.5 py-3 rounded-lg border transition-colors cursor-pointer flex items-center gap-3 ${
                        isNap && isSleeping
                          ? 'border-[#e9c47b] bg-[#e9c47b]/16'
                          : 'border-[#e9c47b]/24 bg-[#0d121e] hover:border-[#e9c47b]/70 hover:bg-[#e9c47b]/10'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg border border-[#e9c47b]/25 flex items-center justify-center shrink-0">
                        <ActivityGlyph id={act.id} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-xs sm:text-sm text-[#f6f0e4] truncate">
                          {isNap && isSleeping ? 'Thức dậy ngồi chèo' : act.title}
                        </div>
                        <div className="text-[11px] text-[#b9c1cf] mt-0.5 line-clamp-2">{act.subtitle}</div>
                      </div>
                      <span className="text-xs font-semibold text-[#e9c47b] tabular-nums shrink-0">
                        +{act.points}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'creatures' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'land', 'water', 'sky'] as const).map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHabitatFilter(h)}
                      className={`px-2.5 py-1 rounded-md text-[11px] cursor-pointer ${
                        habitatFilter === h
                          ? 'bg-[#f5b8c6] text-[#171822] font-semibold'
                          : 'border border-white/15 text-[#c7cdd8]'
                      }`}
                    >
                      {HABITAT_LABEL[h]}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-[#a7d4b8] tabular-nums">
                  Thân thiết cao: {bondedCount}/30
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0d121d] px-3 py-2">
                <span className="text-[11px] text-[#c7beab] shrink-0">Món ăn / Quà cho thú:</span>
                <select
                  value={selectedGiftId}
                  onChange={(e) => setSelectedGiftId(e.target.value)}
                  className="flex-1 rounded border border-white/15 bg-[#0c101a] px-2 py-1 text-xs text-[#f6f0e4]"
                  aria-label="Chọn đồ ăn tặng sinh vật"
                >
                  {GIFT_ITEMS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredCreatures.map((cr) => {
                  const bond = creatureBonds[cr.id] ?? {
                    creatureId: cr.id,
                    affinity: 10,
                    fedCount: 0,
                    petCount: 0,
                    unlockedAnim: false,
                    isCompanion: false,
                    lastGiftAt: 0,
                  };
                  const dist = Math.round(Math.hypot(boatPos.x - cr.x, boatPos.z - cr.z));
                  return (
                    <div
                      key={cr.id}
                      className={`rounded-lg border p-3 space-y-2 ${
                        cr.id === focusedCreatureId
                          ? 'border-[#f5b8c6] bg-[#1b1422]'
                          : bond.isCompanion
                          ? 'border-[#79b897] bg-[#0e1a19]'
                          : 'border-[#e9c47b]/22 bg-[#0d121d]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: cr.primaryColor }}
                            />
                            <span className="font-medium text-xs sm:text-sm text-[#f6f0e4] truncate">
                              {cr.name}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#f5b8c6] mt-0.5">
                            {cr.title} · {dist}m
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#e9c47b] tabular-nums shrink-0">
                          {bond.affinity}/100
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-sm bg-white/10 overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${bond.affinity}%`,
                            backgroundColor: bond.unlockedAnim ? '#79b897' : '#f5b8c6',
                          }}
                        />
                      </div>

                      <p className="text-[11px] text-[#b9c1cf]">{cr.description}</p>
                      {bond.unlockedAnim && (
                        <div className="text-[10px] text-[#a7d4b8]">
                          Đã mở hoạt ảnh đặc biệt · có thể làm bạn đồng hành
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onInteractCreature(cr.id, 'pet')}
                          className="px-2.5 py-1 rounded bg-[#f5b8c6] text-[#171822] text-[11px] font-semibold hover:bg-[#fad0da] cursor-pointer"
                        >
                          Vuốt ve
                        </button>
                        <button
                          type="button"
                          onClick={() => onInteractCreature(cr.id, 'feed', selectedGiftId)}
                          className="px-2.5 py-1 rounded border border-[#e9c47b]/40 text-[11px] text-[#e9c47b] hover:bg-[#e9c47b]/15 cursor-pointer"
                        >
                          Cho ăn
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleCompanion(cr.id)}
                          className={`px-2.5 py-1 rounded border text-[11px] cursor-pointer ${
                            bond.isCompanion
                              ? 'border-[#79b897] bg-[#79b897]/20 text-[#a7d4b8]'
                              : 'border-white/15 text-[#c7cdd8] hover:border-[#79b897]/60'
                          }`}
                        >
                          {bond.isCompanion ? 'Đang đồng hành' : 'Đồng hành'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'npcs' && (
            <div className="space-y-3">
              <p className="text-xs text-[#c7beab]">
                Các cư dân ghi nhớ hành trình của hai bạn. Nếu NPC xin ôm hoặc hôn gió, từ chối hoàn toàn không bị trừ điểm.
              </p>
              <div className="space-y-2.5">
                {LAKE_NPCS.map((npc) => {
                  const st = npcStates[npc.id] ?? {
                    npcId: npc.id,
                    affinity: 15,
                    talkedCount: 0,
                    invited: false,
                    coopCompleted: false,
                    goalProgress: 20,
                    memories: [],
                    pendingPrompt: null,
                  };
                  const dist = Math.round(Math.hypot(boatPos.x - npc.x, boatPos.z - npc.z));
                  return (
                    <div
                      key={npc.id}
                      className={`rounded-lg border p-3.5 space-y-2 ${
                        npc.id === focusedNpcId
                          ? 'border-[#f5b8c6] bg-[#1b1422]'
                          : 'border-[#e9c47b]/25 bg-[#0d121d]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-[#e9c47b]">
                            {npc.roleTitle} · {dist}m
                          </div>
                          <div className="font-display text-xl font-semibold text-[#f6f0e4]">
                            {npc.name}
                          </div>
                        </div>
                        <div className="text-right text-[11px] tabular-nums">
                          <div className="text-[#f5b8c6]">Thân thiết {st.affinity}/100</div>
                          <div className="text-[#a7d4b8]">Ước mơ {st.goalProgress}%</div>
                        </div>
                      </div>

                      <p className="text-xs text-[#cfc8b8]">{npc.personality}</p>
                      <p className="text-[11px] text-[#e9c47b]/90">Ước mơ: {npc.dream}</p>

                      {st.memories.length > 0 && (
                        <div className="text-[11px] text-[#a7d4b8]">
                          Ký ức chung: {st.memories.join(' · ')}
                        </div>
                      )}

                      {st.pendingPrompt && (
                        <div className="rounded-md border border-[#f5b8c6]/45 bg-[#231624] p-2.5 space-y-2">
                          <div className="text-xs text-[#f5b8c6]">
                            {npc.name} nhẹ nhàng xin một{' '}
                            {st.pendingPrompt === 'kiss' ? 'nụ hôn gió' : 'cái ôm ấm áp'}.
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => onRespondNpcRomance(npc.id, true)}
                              className="px-3 py-1 rounded bg-[#f5b8c6] text-[#171822] text-xs font-semibold cursor-pointer"
                            >
                              Đồng ý (+14 Thân thiết)
                            </button>
                            <button
                              type="button"
                              onClick={() => onRespondNpcRomance(npc.id, false)}
                              className="px-3 py-1 rounded border border-white/20 text-xs text-[#dfd7c8] cursor-pointer"
                            >
                              Từ chối lịch sự (0 trừ điểm)
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onTalkNpc(npc.id)}
                          className="px-3 py-1.5 rounded-md bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] cursor-pointer"
                        >
                          Trò chuyện
                        </button>
                        <button
                          type="button"
                          onClick={() => onGiftNpc(npc.id, selectedGiftId)}
                          className="px-3 py-1.5 rounded-md border border-[#e9c47b]/35 text-xs text-[#e9c47b] hover:bg-[#e9c47b]/15 cursor-pointer"
                        >
                          Tặng {GIFT_ITEMS.find((g) => g.id === selectedGiftId)?.name}
                        </button>
                        {!st.coopCompleted && (
                          <button
                            type="button"
                            onClick={() => onCoopNpc(npc.id)}
                            className="px-3 py-1.5 rounded-md border border-[#79b897]/40 text-xs text-[#a7d4b8] hover:bg-[#79b897]/15 cursor-pointer"
                          >
                            {npc.coopTaskLabel} (+{npc.coopReward})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onInviteNpc(npc.id)}
                          className="px-2.5 py-1.5 rounded-md border border-white/15 text-xs text-[#dfd7c8] cursor-pointer"
                        >
                          {st.invited ? 'Đã mời' : 'Mời lên thuyền'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'customize' && (
            <div className="space-y-4">
              {/* Couple Minigames */}
              <div className="rounded-lg border border-[#e9c47b]/30 bg-[#0d121d] p-3.5 space-y-2.5">
                <div className="text-xs font-semibold text-[#e9c47b]">Minigame Cặp Đôi Trên Hồ</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-testid="minigame-slalom-btn"
                    onClick={() => {
                      onStartMinigame('slalom');
                      onClose();
                    }}
                    className="text-left p-3 rounded-lg border border-[#e9c47b]/35 bg-[#121928] hover:border-[#e9c47b] cursor-pointer"
                  >
                    <div className="font-medium text-xs sm:text-sm text-[#f6f0e4]">
                      {slalomActive ? 'Đang đua: Vượt 8 phao' : 'Chèo thuyền vượt chướng ngại'}
                    </div>
                    <div className="text-[11px] text-[#b9c1cf] mt-0.5">
                      Lướt qua 8 cổng phao vàng quanh vùng vịnh (+180 Đồng điệu).
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="minigame-duofish-btn"
                    onClick={() => {
                      onStartMinigame('duo_fishing');
                      onClose();
                    }}
                    className="text-left p-3 rounded-lg border border-[#f5b8c6]/35 bg-[#191423] hover:border-[#f5b8c6] cursor-pointer"
                  >
                    <div className="font-medium text-xs sm:text-sm text-[#f6f0e4]">
                      {duoFishingActive ? 'Đang mở: Câu cá đôi (+25%)' : 'Thử thách Câu Cá Đôi'}
                    </div>
                    <div className="text-[11px] text-[#b9c1cf] mt-0.5">
                      Cùng nhau thả cần với tỷ lệ cá quý cao hơn & thưởng điểm đôi.
                    </div>
                  </button>
                </div>
              </div>

              {/* Chibi Customization */}
              <div className="rounded-lg border border-white/12 bg-[#0d121d] p-3.5 space-y-3">
                <div className="text-xs font-semibold text-[#f5b8c6]">Tùy Biến Nhân Vật Chibi</div>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#b5bcc8]">Kiểu tóc</div>
                  <div className="flex flex-wrap gap-1.5">
                    {AVATAR_HAIR_STYLES.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => onChangeAvatar({ ...avatarCustom, hairStyle: h.id })}
                        className={`px-2.5 py-1 rounded text-xs cursor-pointer ${
                          avatarCustom.hairStyle === h.id
                            ? 'bg-[#e9c47b] text-[#151821] font-semibold'
                            : 'border border-white/15 text-[#d8d2c5]'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#b5bcc8]">Trang phục</div>
                  <div className="flex flex-wrap gap-1.5">
                    {AVATAR_OUTFIT_STYLES.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => onChangeAvatar({ ...avatarCustom, outfitStyle: o.id })}
                        className={`px-2.5 py-1 rounded text-xs cursor-pointer ${
                          avatarCustom.outfitStyle === o.id
                            ? 'bg-[#f5b8c6] text-[#171822] font-semibold'
                            : 'border border-white/15 text-[#d8d2c5]'
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#b5bcc8]">Phụ kiện</div>
                  <div className="flex flex-wrap gap-1.5">
                    {AVATAR_ACCESSORIES.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => onChangeAvatar({ ...avatarCustom, accessory: a.id })}
                        className={`px-2.5 py-1 rounded text-xs cursor-pointer ${
                          avatarCustom.accessory === a.id
                            ? 'bg-[#79b897] text-[#121c18] font-semibold'
                            : 'border border-white/15 text-[#d8d2c5]'
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="text-[11px] text-[#b5bcc8] mb-1.5">Màu tóc</div>
                    <div className="flex flex-wrap gap-2">
                      {AVATAR_COLOR_SWATCHES.map((hex) => (
                        <button
                          key={`hair-${hex}`}
                          type="button"
                          aria-label={`Chọn màu tóc ${hex}`}
                          onClick={() => onChangeAvatar({ ...avatarCustom, hairColor: hex })}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            avatarCustom.hairColor === hex ? 'border-[#e9c47b] scale-110' : 'border-white/25'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#b5bcc8] mb-1.5">Màu trang phục</div>
                    <div className="flex flex-wrap gap-2">
                      {AVATAR_COLOR_SWATCHES.map((hex) => (
                        <button
                          key={`outfit-${hex}`}
                          type="button"
                          aria-label={`Chọn màu trang phục ${hex}`}
                          onClick={() => onChangeAvatar({ ...avatarCustom, outfitColor: hex })}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            avatarCustom.outfitColor === hex ? 'border-[#e9c47b] scale-110' : 'border-white/25'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Joystick Settings */}
              <div className="rounded-lg border border-white/12 bg-[#0d121d] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#a7d4b8]">
                    Cài đặt Joystick Điện Thoại
                  </span>
                  <button
                    type="button"
                    onClick={onResetJoystick}
                    className="text-[11px] text-[#b5bcc8] hover:text-[#e9c47b] underline cursor-pointer"
                  >
                    Mặc định ({DEFAULT_JOYSTICK_SETTINGS.sizePx}px)
                  </button>
                </div>

                <label className="block space-y-1 text-xs">
                  <div className="flex justify-between text-[#cfc8b8] tabular-nums">
                    <span>Kích thước cần lái</span>
                    <span>{joystickSettings.sizePx} px</span>
                  </div>
                  <input
                    type="range"
                    min={96}
                    max={168}
                    step={4}
                    value={joystickSettings.sizePx}
                    onChange={(e) =>
                      onChangeJoystick(
                        clampJoystickSettings({
                          ...joystickSettings,
                          sizePx: Number(e.target.value),
                        }),
                      )
                    }
                    className="w-full accent-[#e9c47b]"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <div className="flex justify-between text-[#cfc8b8] tabular-nums">
                    <span>Độ mờ (Opacity)</span>
                    <span>{Math.round(joystickSettings.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={1}
                    step={0.05}
                    value={joystickSettings.opacity}
                    onChange={(e) =>
                      onChangeJoystick(
                        clampJoystickSettings({
                          ...joystickSettings,
                          opacity: Number(e.target.value),
                        }),
                      )
                    }
                    className="w-full accent-[#e9c47b]"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <div className="flex justify-between text-[#cfc8b8] tabular-nums">
                    <span>Vùng chết (Deadzone)</span>
                    <span>{Math.round(joystickSettings.deadzone * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.04}
                    max={0.32}
                    step={0.02}
                    value={joystickSettings.deadzone}
                    onChange={(e) =>
                      onChangeJoystick(
                        clampJoystickSettings({
                          ...joystickSettings,
                          deadzone: Number(e.target.value),
                        }),
                      )
                    }
                    className="w-full accent-[#e9c47b]"
                  />
                </label>
              </div>
            </div>
          )}

          {activeTab === 'cooking' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BOAT_RECIPES.map((item) => {
                  const active = item.id === recipe.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`recipe-${item.id}`}
                      onClick={() => setSelectedRecipeId(item.id)}
                      className={`w-full text-left px-3.5 py-3 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#e9c47b] bg-[#e9c47b]/14'
                          : 'border-[#e9c47b]/22 bg-[#0d121e] hover:border-[#e9c47b]/55'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="font-medium text-sm text-[#f6f0e4]">{item.name}</div>
                        <span className="text-xs font-semibold text-[#e9c47b] tabular-nums shrink-0">
                          +{item.points}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#b9c1cf]">{item.description}</p>
                      <p className="mt-1 text-[11px] text-[#f2b880]">
                        {item.usesFish ? 'Ngon hơn với cá vừa câu (+30)' : 'Có sẵn thảo mộc trên thuyền'}
                      </p>
                    </button>
                  );
                })}
              </div>

              {recipe.usesFish && (
                <div className="pt-3 border-t border-white/10">
                  <div className="text-xs text-[#e9c47b] mb-2">
                    Thêm cá từ giỏ để tăng hương vị (+30 Đồng điệu)
                  </div>
                  {catches.length === 0 ? (
                    <p className="text-xs text-[#9aa3b2]">
                      Giỏ cá hiện trống — bếp vẫn nấu được với gia vị sẵn có.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedFishId('')}
                        className={`px-2.5 py-1.5 rounded-md border text-xs cursor-pointer ${
                          !activeFishId
                            ? 'border-[#e9c47b] bg-[#e9c47b]/18 text-[#f6f0e4]'
                            : 'border-white/15 text-[#b5bcc8]'
                        }`}
                      >
                        Không dùng cá giỏ
                      </button>
                      {catches.slice(-4).reverse().map((fish) => {
                        const chosen = activeFishId === fish.id;
                        return (
                          <button
                            key={fish.id}
                            type="button"
                            onClick={() => setSelectedFishId(fish.id)}
                            className={`px-2.5 py-1.5 rounded-md border text-xs cursor-pointer ${
                              chosen
                                ? 'border-[#e9c47b] bg-[#e9c47b]/20 text-[#e9c47b]'
                                : 'border-white/15 text-[#d6cec0] hover:border-[#e9c47b]/45'
                            }`}
                          >
                            {fish.speciesName} ({fish.weightKg.toFixed(1)}kg)
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                <div className="text-xs italic text-[#dfd7c8]">“{recipe.aromaNote}”</div>
                <button
                  type="button"
                  data-testid="cook-confirm-btn"
                  onClick={() => onCook(recipe, activeFishId)}
                  className="px-4 py-2 rounded-lg bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                >
                  Nhóm bếp nấu ngay (+{cookPoints})
                </button>
              </div>
            </div>
          )}

          {activeTab === 'fishing' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 border-b border-white/10 pb-2">
                <button
                  type="button"
                  onClick={() => setFishSubTab('rod')}
                  className={`text-xs font-semibold pb-1 cursor-pointer ${
                    fishSubTab === 'rod' ? 'text-[#e9c47b] border-b border-[#e9c47b]' : 'text-[#b5bcc8]'
                  }`}
                >
                  Cần câu · {regionName}
                </button>
                <button
                  type="button"
                  onClick={() => setFishSubTab('basket')}
                  className={`text-xs font-semibold pb-1 cursor-pointer tabular-nums ${
                    fishSubTab === 'basket' ? 'text-[#e9c47b] border-b border-[#e9c47b]' : 'text-[#b5bcc8]'
                  }`}
                >
                  Giỏ & Bộ sưu tập ({catches.length} · {discoveredCount}/{FISH_SPECIES.length} loài)
                </button>
              </div>

              {fishSubTab === 'rod' ? (
                <div className="rounded-lg border border-[#e9c47b]/25 bg-[#0d121d] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#dfd7c8] max-w-md leading-relaxed">
                      {fishingPhase === 'idle' &&
                        `Thả cần giữa làn nước trong vùng ${regionName} để ngắm cá bơi lại đớp mồi.`}
                      {(fishingPhase === 'casting' || fishingPhase === 'waiting') &&
                        'Đóng hộp này hoặc nhìn ra mạn phải thuyền để thấy cá bơi tới phao!'}
                      {fishingPhase === 'bite' && 'Cá đang cắn câu! Giật cần ngay!'}
                      {fishingPhase === 'caught' && lastCatch && `Tuyệt vời! Vừa câu được ${lastCatch.speciesName}.`}
                      {fishingPhase === 'missed' && 'Chậm một nhịp rồi — chú cá vừa lặn sâu.'}
                    </p>
                    <div className="flex items-center gap-2">
                      {(fishingPhase === 'idle' || fishingPhase === 'caught' || fishingPhase === 'missed') && (
                        <button
                          type="button"
                          onClick={() => {
                            onCast();
                            onClose();
                          }}
                          className="px-4 py-2 rounded-lg bg-[#e9c47b] text-[#151821] text-xs font-semibold hover:bg-[#f2d291] cursor-pointer whitespace-nowrap"
                        >
                          Thả cần & ngắm mặt hồ
                        </button>
                      )}
                      {fishingPhase === 'bite' && (
                        <button
                          type="button"
                          onClick={onReel}
                          className="px-4 py-2 rounded-lg bg-[#f3cb6c] text-[#151821] text-xs font-bold hover:bg-[#fae094] cursor-pointer whitespace-nowrap"
                        >
                          Giật cần ngay!
                        </button>
                      )}
                      {fishingPhase !== 'idle' && (
                        <button
                          type="button"
                          onClick={onCloseFishing}
                          className="px-3 py-2 rounded-lg border border-white/15 text-xs text-[#cbd5e1] cursor-pointer"
                        >
                          Thu cần
                        </button>
                      )}
                    </div>
                  </div>
                  {fishingPhase === 'caught' && lastCatch && (
                    <div className="flex items-center gap-3 pt-2 border-t border-white/10">
                      <FishPortrait
                        src={lastCatchDef?.imageUrl}
                        alt={lastCatch.speciesName}
                        colorHex={lastCatch.colorHex || lastCatchDef?.colorHex || '#e9c47b'}
                        className="w-24"
                      />
                      <div className="min-w-0">
                        <div className="font-display text-lg font-semibold" style={{ color: RARITY_COLOR[lastCatch.rarity] }}>
                          {lastCatch.speciesName} · {lastCatch.weightKg.toFixed(2)} kg
                        </div>
                        <p className="text-xs italic text-[#dfd7c8]">“{lastCatch.quote}”</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {catches.length === 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {FISH_SPECIES.map((sp) => (
                        <div key={sp.id} className="flex items-center gap-2 p-2 rounded-lg border border-white/10 bg-white/4">
                          <FishPortrait src={sp.imageUrl} alt={sp.name} colorHex={sp.colorHex} className="w-14" />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate" style={{ color: RARITY_COLOR[sp.rarity] }}>
                              {sp.name}
                            </div>
                            <div className="text-[11px] text-[#9aa3b2]">
                              {RARITY_LABEL[sp.rarity]} · +{sp.points}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    catches.slice().reverse().map((fish) => {
                      const def = FISH_SPECIES.find((s) => s.id === fish.speciesId);
                      return (
                        <div
                          key={fish.id}
                          className="flex items-center justify-between gap-2.5 py-2 border-b border-white/10 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FishPortrait
                              src={def?.imageUrl}
                              alt={fish.speciesName}
                              colorHex={fish.colorHex || def?.colorHex || '#e9c47b'}
                              className="w-14"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold truncate" style={{ color: RARITY_COLOR[fish.rarity] }}>
                                {fish.speciesName} · {fish.weightKg.toFixed(2)} kg
                              </div>
                              <div className="text-[#c7beab] text-[11px] truncate">
                                {fish.regionName} · {fish.caughtBy}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onReleaseFish(fish.id)}
                            className="px-2.5 py-1 rounded border border-[#79b897]/40 text-[11px] text-[#a7d4b8] hover:bg-[#79b897]/15 shrink-0 cursor-pointer"
                          >
                            Thả cầu may (+25)
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'locations' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên địa điểm hoặc khung cảnh..."
                  className="flex-1 rounded-lg border border-[#e9c47b]/25 bg-[#0c101a] px-3 py-2 text-xs text-[#f6f0e4] placeholder:text-[#7c8594] focus:outline-none focus:border-[#e9c47b]"
                />
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => setRegionFilter('all')}
                    className={`px-2.5 py-1.5 rounded-md text-[11px] whitespace-nowrap cursor-pointer ${
                      regionFilter === 'all'
                        ? 'bg-[#f5b8c6] text-[#171822] font-semibold'
                        : 'border border-white/15 text-[#c7cdd8]'
                    }`}
                  >
                    Tất cả (50)
                  </button>
                  {WORLD_REGIONS.map((reg) => (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => setRegionFilter(reg.id)}
                      className={`px-2.5 py-1.5 rounded-md text-[11px] whitespace-nowrap cursor-pointer ${
                        regionFilter === reg.id
                          ? 'bg-[#f5b8c6] text-[#171822] font-semibold'
                          : 'border border-white/15 text-[#c7cdd8]'
                      }`}
                    >
                      {reg.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {filteredSpots.map(({ spot, dist, visited }) => {
                  const inRange = dist <= spot.radius;
                  return (
                    <div
                      key={spot.id}
                      className={`rounded-lg border px-3.5 py-3 transition-colors ${
                        visited
                          ? 'border-[#79b897]/40 bg-[#0e151a]'
                          : inRange
                          ? 'border-[#f5b8c6]/60 bg-[#1a1320]'
                          : 'border-[#e9c47b]/20 bg-[#0d121d]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-[#f5b8c6]">
                            {spot.regionName} · {dist} m
                          </div>
                          <div className="mt-0.5 font-display text-lg font-semibold leading-snug text-[#f6f0e4]">
                            {spot.name}
                          </div>
                          <p className="mt-1 text-xs text-[#cfc8b8] leading-relaxed">{spot.caption}</p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          {visited ? (
                            <span className="text-xs font-semibold text-[#79b897] whitespace-nowrap">
                              Đã check-in
                            </span>
                          ) : inRange ? (
                            <button
                              type="button"
                              onClick={() => onCheckIn(spot.id)}
                              className="px-3 py-1.5 rounded-md bg-[#f5b8c6] text-[#171822] text-xs font-semibold hover:bg-[#fad0da] cursor-pointer whitespace-nowrap"
                            >
                              Check-in · +{spot.points}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                onNavigateToSpot(spot);
                                onClose();
                              }}
                              className="px-3 py-1.5 rounded-md border border-[#e9c47b]/40 text-xs text-[#e9c47b] hover:bg-[#e9c47b]/14 cursor-pointer whitespace-nowrap"
                            >
                              Lái thuyền tới
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'journal' && (
            <div className="space-y-2.5">
              {STORY_CHAPTERS.map((chapter) => {
                const unlocked = doneSet.has(chapter.gateId);
                const choiceIdx = storyChoices[chapter.id];
                const chosen = typeof choiceIdx === 'number' ? chapter.choices[choiceIdx] : null;
                return (
                  <div
                    key={chapter.id}
                    className={`rounded-lg border px-4 py-3 transition-colors ${
                      unlocked
                        ? 'border-[#e9c47b]/30 bg-[#0e1320]'
                        : 'border-white/10 bg-[#0b0f18]/70 opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wider text-[#e9c47b]/85">
                          {chapter.number} · {chapter.regionName}
                        </div>
                        <div className="mt-0.5 font-display text-xl font-semibold leading-snug">
                          {unlocked ? chapter.title : 'Cổng sen chưa thắp sáng'}
                        </div>
                      </div>
                      {unlocked && (
                        <button
                          type="button"
                          onClick={() => onSelectChapter(chapter.id)}
                          className="px-3 py-1.5 rounded-md border border-[#e9c47b]/35 text-xs text-[#f6f0e4] hover:bg-[#e9c47b]/15 shrink-0 cursor-pointer"
                        >
                          Mở thẻ đọc
                        </button>
                      )}
                    </div>
                    {unlocked ? (
                      <div className="mt-1.5 text-xs text-[#e9c47b]">
                        {chosen ? `Kỷ vật: ${chosen.keepsake}` : chapter.excerpt}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-[#8f98a8]">
                        Chèo thuyền tới vùng {chapter.regionName} để mở chương này.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
