import React from 'react';

interface TitleOverlayProps {
  onStartSolo: () => void;
  onOpenRoomModal: () => void;
  roomCode: string | null;
  playerCount: number;
}

export function TitleOverlay({
  onStartSolo,
  onOpenRoomModal,
  roomCode,
  playerCount,
}: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 md:p-12 lg:p-14">
      {/* Seamless atmospheric corner scrim so Vietnamese display type reads effortlessly over sky/peaks */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 w-[64vw] h-[58vh] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 85% 85% at 14% 18%, rgba(10, 16, 30, 0.72) 0%, rgba(10, 16, 30, 0.34) 48%, rgba(10, 16, 30, 0) 82%)',
        }}
      />

      {/* Upper-left calm sky negative space: bespoke SVG emblem + title lockup */}
      <div className="relative max-w-md pointer-events-auto">
        <div className="inline-block">
          {/* Custom inline SVG crest emblem matching the arch bridge & lantern world */}
          <svg
            width="64"
            height="34"
            viewBox="0 0 64 34"
            fill="none"
            aria-hidden="true"
            className="mb-3"
          >
            <path
              d="M6 26C14 10 50 10 58 26"
              stroke="#e9c47b"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M14 26C21 17 43 17 50 26"
              stroke="#f6f0e4"
              strokeOpacity="0.6"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M32 6L35.2 10.6L32 15.2L28.8 10.6L32 6Z"
              fill="#e9c47b"
              fillOpacity="0.92"
            />
            <line
              x1="4"
              y1="26.5"
              x2="60"
              y2="26.5"
              stroke="#e9c47b"
              strokeOpacity="0.55"
              strokeWidth="1"
            />
            <line
              x1="18"
              y1="30.5"
              x2="46"
              y2="30.5"
              stroke="#f6f0e4"
              strokeOpacity="0.38"
              strokeWidth="1"
            />
          </svg>

          <h1
            className="font-display font-semibold tracking-tight text-[#f6f0e4] hud-text-shadow leading-[1.02]"
            style={{ fontSize: 'clamp(2.75rem, 5.2vw, 4.5rem)', textWrap: 'balance' }}
          >
            Hoàng Hôn Đôi
          </h1>

          <p className="mt-2.5 text-sm md:text-[15px] text-[#e7e1d4]/90 hud-text-shadow leading-relaxed max-w-sm">
            Chèo thuyền qua vịnh đá, thả đèn ước nguyện và lắng nghe nhịp tim đồng điệu cùng người thương.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartSolo();
              }}
              className="px-7 py-3 rounded-lg bg-[#e9c47b] text-[#151821] text-sm font-semibold tracking-wide hover:bg-[#f2d291] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6f0e4] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
            >
              Bắt Đầu Chơi
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenRoomModal();
              }}
              className="px-5 py-3 rounded-lg border border-[#e9c47b]/45 bg-[#121722]/82 text-[#f6f0e4] text-sm font-medium hover:bg-[#1b2231]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e9c47b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {roomCode ? `Phòng ${roomCode} (${playerCount}/2)` : 'Phòng Cặp Đôi'}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom safe margin: clean flat borderless inline control hint */}
      <div className="flex items-center justify-between gap-4 text-xs text-[#ece5d8]/82 hud-text-shadow">
        <p className="whitespace-nowrap truncate">
          W/A/S/D Chèo thuyền · Space Lướt nhanh · E Thả đèn · Q Câu hỏi đôi · C Đổi góc nhìn
        </p>
      </div>
    </div>
  );
}
