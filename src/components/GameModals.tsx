import React, { useEffect, useRef, useState } from 'react';
import type {
  ChatMessage,
  CoupleActivityKind,
  FishCatchRecord,
  PlayerIdentity,
  TargetFps,
  TelepathySession,
} from '../game/protocol';
import {
  CHECKIN_SPOTS,
  COUPLE_ACTIVITIES,
  FISH_SPECIES,
  FPS_OPTIONS,
  QUICK_CHAT_PHRASES,
  STORY_CHAPTERS,
  TELEPATHY_QUESTIONS,
  normalizeRoomCode,
  type StoryChapter,
} from '../game/rules';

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
  onSelectFps,
  onResume,
  onCycleMood,
  onRestart,
  onBackToTitle,
}: {
  targetFps: TargetFps;
  liveFps: number;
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

export function ChapterModal({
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
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b12]/68">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="chapter-modal-title"
        className="modal-enter w-full max-w-lg rounded-xl border border-[#e9c47b]/35 p-6 md:p-8 text-[#f6f0e4] shadow-2xl"
        style={PANEL_STYLE}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-[#e9c47b]">
              {chapter.number} · {chapter.regionName}
            </div>
            <h2
              id="chapter-modal-title"
              data-testid="chapter-title"
              className="mt-1 font-display text-3xl md:text-4xl font-semibold leading-tight"
            >
              {chapter.title}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Đóng chương truyện"
            onClick={onClose}
            className="w-8 h-8 rounded-md text-[#b5bcc8] hover:text-[#f6f0e4] cursor-pointer flex items-center justify-center shrink-0"
          >
            ✕
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#e6dfd1]">
          {chapter.excerpt}
        </p>

        <blockquote className="mt-4 pl-3.5 border-l-2 border-[#e9c47b]/55 font-display italic text-lg leading-snug text-[#f2dfba]">
          {chapter.quote}
        </blockquote>

        <div className="mt-5 space-y-2.5">
          <div className="text-[11px] uppercase tracking-wider text-[#b5bcc8]">
            {chosen ? 'Khoảnh khắc hai bạn đã chọn' : 'Hãy chọn một kỷ niệm cho chương này'}
          </div>
          {chapter.choices.map((opt, idx) => {
            const isSelected = selectedChoice === idx;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => onChoose(idx)}
                className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#e9c47b] bg-[#e9c47b]/16 text-[#f6f0e4]'
                    : 'border-[#e9c47b]/22 bg-[#0d121e] text-[#dfd9cc] hover:border-[#e9c47b]/60'
                }`}
              >
                <div className="font-medium">{opt.label}</div>
                {isSelected && (
                  <div className="mt-1.5 text-xs text-[#d6ceb9] leading-relaxed">
                    {opt.response}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {chosen && (
          <div className="mt-4 px-3.5 py-2.5 rounded-lg border border-[#e9c47b]/30 bg-[#0d121d] text-xs flex items-center justify-between gap-3">
            <span className="text-[#c7beab]">Đã lưu kỷ vật</span>
            <span className="text-[#e9c47b] font-medium">{chosen.keepsake}</span>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg bg-[#e9c47b] text-[#151821] text-sm font-semibold hover:bg-[#f2d291] transition-colors cursor-pointer"
          >
            {chosen ? 'Tiếp tục hành trình' : 'Để sau rồi chọn'}
          </button>
        </div>
      </div>
    </div>
  );
}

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

  return (
    <div
      data-testid="fishing-widget"
      className="fixed bottom-28 left-1/2 -translate-x-1/2 z-30 w-[92vw] max-w-md rounded-xl border border-[#e9c47b]/35 p-4 text-[#f6f0e4] shadow-2xl"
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
          <div className="max-h-52 overflow-y-auto space-y-2 pr-0.5">
            {catches.length === 0 ? (
              <div className="py-4 text-center space-y-2">
                <p className="text-xs text-[#9aa3b2]">
                  Giỏ cá còn trống. Hồ có {FISH_SPECIES.length} loài cá lãng mạn đang chờ hai bạn!
                </p>
                <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                  {FISH_SPECIES.slice(0, 6).map((sp) => (
                    <span
                      key={sp.id}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/5 text-[10px] text-[#c7beab]"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: sp.colorHex }}
                      />
                      {sp.name.replace(/^Cá\s+/, '')}
                    </span>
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
                    className="flex items-start justify-between gap-2.5 py-2 border-b border-white/10 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full mt-0.5 shrink-0 border border-white/25"
                        style={{ backgroundColor: swatch }}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold" style={{ color: RARITY_COLOR[fish.rarity] }}>
                          {fish.speciesName} · {fish.weightKg.toFixed(2)} kg
                        </div>
                        <div className="text-[#c7beab] mt-0.5 text-[11px]">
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
                Thả câu lặng lẽ giữa mặt hồ để đón những loài cá đặc trưng vùng {regionName}.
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
              <p className="text-xs text-[#e9c47b]">
                {phase === 'casting' ? 'Phao đang chạm mặt hồ...' : 'Đang chờ cá cắn câu... Quan sát phao nhé!'}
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
                Cá đã cắn câu! Giật cần ngay trước khi tuột!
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
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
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
          )}

          {phase === 'missed' && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-[#f09b8c]">
                Chậm một nhịp rồi — cá vừa bơi đi mất!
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
        className="modal-enter w-full max-w-lg rounded-xl border border-[#e9c47b]/32 p-6 md:p-7 text-[#f6f0e4] shadow-2xl"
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
