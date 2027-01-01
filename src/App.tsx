import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  ActivitiesModal,
  ChapterModal,
  ChatDrawer,
  FishingWidget,
  JournalModal,
  LanternModal,
  PauseModal,
  PolaroidModal,
  RoomModal,
  TelepathyModal,
  VictoryModal,
} from './components/GameModals';
import { TitleOverlay } from './components/TitleOverlay';
import { CoupleSocketClient } from './game/network';
import type {
  ChatMessage,
  CoupleActivityKind,
  FishCatchRecord,
  PlayerIdentity,
  ReactionKind,
  ServerToClientMessage,
  TargetFps,
  TelepathySession,
  TimeMoodId,
} from './game/protocol';
import {
  CHECKIN_SPOTS,
  COUPLE_ACTIVITIES,
  LANTERN_GATES,
  STORY_CHAPTERS,
  TELEPATHY_QUESTIONS,
  clampTargetFps,
  evaluateTelepathyAnswers,
  findNearbyCheckIn,
  findNearestUncompletedGate,
  findRegionForPosition,
  nextMood,
  nextTargetFps,
  rollCatchFish,
  sanitizeChatMessage,
  sanitizeDisplayName,
} from './game/rules';
import {
  LakeSceneEngine,
  type CameraMode,
  type EngineCallbacks,
  type FishingVisualState,
} from './three/LakeSceneEngine';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
type ActiveModal =
  | 'none'
  | 'room'
  | 'lantern'
  | 'telepathy'
  | 'journal'
  | 'chapter'
  | 'activities'
  | 'polaroid';

interface FloatingReaction {
  id: string;
  sender: string;
  kind: ReactionKind;
}

const CAMERA_CYCLE: CameraMode[] = ['chase', 'romantic', 'firstPerson', 'aerial'];
const REACTION_HOTKEYS: ReactionKind[] = ['heart', 'spark', 'kiss'];
const FPS_STORAGE_KEY = 'hoanghondoi_fps';
const CHAT_STORAGE_KEY = 'hoanghondoi_chat';
const CHECKINS_STORAGE_KEY = 'hoanghondoi_checkins';
const FISH_STORAGE_KEY = 'hoanghondoi_fish';

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<LakeSceneEngine | null>(null);
  const socketRef = useRef<CoupleSocketClient | null>(null);
  const toastTimerRef = useRef<number>(0);

  const [phase, setPhase] = useState<GamePhase>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [moodId, setMoodId] = useState<TimeMoodId>('sunset');
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [targetFps, setTargetFps] = useState<TargetFps>(() => {
    try {
      return clampTargetFps(window.localStorage.getItem(FPS_STORAGE_KEY));
    } catch {
      return 60;
    }
  });
  const [liveFps, setLiveFps] = useState<number>(60);
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [orbitActive, setOrbitActive] = useState(false);

  const [chatOpen, setChatOpen] = useState(false);
  const [unreadChat, setUnreadChat] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    loadJsonStorage<ChatMessage[]>(CHAT_STORAGE_KEY, []),
  );
  const [visitedCheckIns, setVisitedCheckIns] = useState<string[]>(() =>
    loadJsonStorage<string[]>(CHECKINS_STORAGE_KEY, []),
  );

  const [fishingOpen, setFishingOpen] = useState(false);
  const [fishingPhase, setFishingPhase] = useState<FishingVisualState>('idle');
  const [fishCatches, setFishCatches] = useState<FishCatchRecord[]>(() =>
    loadJsonStorage<FishCatchRecord[]>(FISH_STORAGE_KEY, []),
  );
  const [lastCatch, setLastCatch] = useState<FishCatchRecord | null>(null);
  const [polaroidUrl, setPolaroidUrl] = useState('');
  const fishingTimerRef = useRef<number>(0);

  const [harmonyScore, setHarmonyScore] = useState(0);
  const [syncStreak, setSyncStreak] = useState(0);
  const [completedGates, setCompletedGates] = useState<string[]>([]);
  const [storyChoices, setStoryChoices] = useState<Record<string, number>>({});
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [lanternsCount, setLanternsCount] = useState(0);
  const [boatPos, setBoatPos] = useState({ x: 0, z: 14, heading: 0 });

  const [selfId, setSelfId] = useState('solo-player');
  const [playerName, setPlayerName] = useState('Minh Anh');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [players, setPlayers] = useState<PlayerIdentity[]>([]);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [copiedRoom, setCopiedRoom] = useState(false);

  const [toastText, setToastText] = useState<string | null>(null);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [telepathySession, setTelepathySession] = useState<TelepathySession | null>(null);
  const questionIdxRef = useRef(0);
  const victoryPendingRef = useRef(false);
  const victoryShownRef = useRef(false);

  const showToast = useCallback((text: string) => {
    setToastText(text);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, 3400);
  }, []);

  const pushReaction = useCallback((id: string, sender: string, kind: ReactionKind) => {
    setReactions((prev) => {
      if (prev.some((r) => r.id === id)) return prev;
      return [...prev.slice(-3), { id, sender, kind }];
    });
    const idx = Math.max(0, REACTION_HOTKEYS.indexOf(kind));
    engineRef.current?.playReactionChime(idx);
    window.setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2300);
  }, []);

  // Keep body data-state in sync for accessibility & automated state inspection
  useEffect(() => {
    document.body.dataset.state = phase;
    engineRef.current?.setMode(phase);
  }, [phase]);

  // Ref mirroring latest state for stable WebGL & WebSocket callbacks
  const stateRef = useRef({
    phase,
    moodId,
    cameraMode,
    targetFps,
    muted,
    musicEnabled,
    dockOpen,
    chatOpen,
    fishingOpen,
    fishingPhase,
    boatPos,
    roomCode,
    selfId,
    playerName,
    completedGates,
    visitedCheckIns,
    harmonyScore,
    activeModal,
  });
  stateRef.current = {
    phase,
    moodId,
    cameraMode,
    targetFps,
    muted,
    musicEnabled,
    dockOpen,
    chatOpen,
    fishingOpen,
    fishingPhase,
    boatPos,
    roomCode,
    selfId,
    playerName,
    completedGates,
    visitedCheckIns,
    harmonyScore,
    activeModal,
  };

  // Persist solo-friendly history locally
  useEffect(() => {
    if (roomCode) return;
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatMessages.slice(-60)));
    } catch {
      // ignore storage errors
    }
  }, [chatMessages, roomCode]);

  useEffect(() => {
    if (roomCode) return;
    try {
      window.localStorage.setItem(CHECKINS_STORAGE_KEY, JSON.stringify(visitedCheckIns));
    } catch {
      // ignore storage errors
    }
  }, [visitedCheckIns, roomCode]);

  useEffect(() => {
    if (roomCode) return;
    try {
      window.localStorage.setItem(FISH_STORAGE_KEY, JSON.stringify(fishCatches.slice(-50)));
    } catch {
      // ignore storage errors
    }
  }, [fishCatches, roomCode]);

  const handleSelectFps = useCallback((fps: TargetFps) => {
    const clean = clampTargetFps(fps);
    setTargetFps(clean);
    engineRef.current?.setTargetFps(clean);
    try {
      window.localStorage.setItem(FPS_STORAGE_KEY, String(clean));
    } catch {
      // ignore storage errors
    }
    showToast(`Đã đặt giới hạn ${clean} Hz`);
  }, [showToast]);

  const handleCycleFps = useCallback(() => {
    handleSelectFps(nextTargetFps(stateRef.current.targetFps));
  }, [handleSelectFps]);

  const clearFishingTimers = useCallback(() => {
    window.clearTimeout(fishingTimerRef.current);
  }, []);

  const handleStartCast = useCallback(() => {
    clearFishingTimers();
    setLastCatch(null);
    setFishingOpen(true);
    setFishingPhase('casting');
    engineRef.current?.setFishingState('casting');

    fishingTimerRef.current = window.setTimeout(() => {
      setFishingPhase('waiting');
      engineRef.current?.setFishingState('waiting');

      const waitMs = 2400 + Math.random() * 2600;
      fishingTimerRef.current = window.setTimeout(() => {
        setFishingPhase('bite');
        engineRef.current?.setFishingState('bite');
        showToast('Cá đang cắn câu! Nhấn [Space] hoặc Giật cần!');

        fishingTimerRef.current = window.setTimeout(() => {
          setFishingPhase('missed');
          engineRef.current?.setFishingState('missed');
        }, 2800);
      }, waitMs);
    }, 320);
  }, [clearFishingTimers, showToast]);

  const handleReelIn = useCallback(() => {
    if (stateRef.current.fishingPhase !== 'bite') return;
    clearFishingTimers();
    const pos = stateRef.current.boatPos;
    const region = findRegionForPosition(pos.x, pos.z);
    const { species, weightKg } = rollCatchFish(region.id);
    const record: FishCatchRecord = {
      id: `fish-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      speciesId: species.id,
      speciesName: species.name,
      rarity: species.rarity,
      weightKg,
      quote: species.quote,
      caughtBy: stateRef.current.playerName,
      regionName: region.name,
      points: species.points,
      colorHex: species.colorHex,
      caughtAt: Date.now(),
    };

    setLastCatch(record);
    setFishingPhase('caught');
    engineRef.current?.setFishingState('caught');

    if (stateRef.current.roomCode) {
      socketRef.current?.send({ type: 'fish:catch', record });
    } else {
      setFishCatches((prev) => [...prev, record]);
      setHarmonyScore((s) => s + record.points);
    }
    showToast(`Câu được ${record.speciesName} (${record.weightKg.toFixed(2)} kg) · +${record.points}`);
  }, [clearFishingTimers, showToast]);

  const handleReleaseFish = useCallback(
    (fishId: string) => {
      if (stateRef.current.roomCode) {
        socketRef.current?.send({ type: 'fish:release', fishId });
      } else {
        setFishCatches((prev) => prev.filter((f) => f.id !== fishId));
        setHarmonyScore((s) => s + 25);
        engineRef.current?.playReactionChime(1);
        showToast('Đã thả cá về hồ cầu may · +25 Đồng điệu');
      }
    },
    [showToast],
  );

  const handleToggleChat = useCallback(() => {
    setChatOpen((open) => {
      const next = !open;
      if (next) setUnreadChat(0);
      return next;
    });
  }, []);

  const handleSendChat = useCallback(
    (rawText: string) => {
      const text = sanitizeChatMessage(rawText);
      if (!text) return;
      const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (stateRef.current.roomCode) {
        socketRef.current?.send({ type: 'chat:send', id, text });
      } else {
        const message: ChatMessage = {
          id,
          senderId: stateRef.current.selfId,
          senderName: stateRef.current.playerName,
          role: 'solo',
          text,
          createdAt: Date.now(),
        };
        setChatMessages((prev) => [...prev.slice(-79), message]);
        engineRef.current?.playReactionChime(0);
      }
    },
    [],
  );

  const handleCheckInSpot = useCallback(
    (spotId: string) => {
      if (stateRef.current.visitedCheckIns.includes(spotId)) return;
      const spot = CHECKIN_SPOTS.find((s) => s.id === spotId);
      if (!spot) return;
      engineRef.current?.markCheckInVisited(spotId);
      engineRef.current?.playChapterUnlock();
      if (stateRef.current.roomCode) {
        socketRef.current?.send({ type: 'checkin:visit', spotId });
      } else {
        setVisitedCheckIns((prev) => (prev.includes(spotId) ? prev : [...prev, spotId]));
        setHarmonyScore((s) => s + spot.points);
        showToast(`Đã check-in ${spot.name} · +${spot.points} Đồng điệu`);
      }
    },
    [showToast],
  );

  const handleResetOrbit = useCallback(() => {
    engineRef.current?.resetCameraOrbit();
    setOrbitActive(false);
  }, []);

  const handleCloseFishing = useCallback(() => {
    clearFishingTimers();
    setFishingOpen(false);
    setFishingPhase('idle');
    engineRef.current?.setFishingState('idle');
  }, [clearFishingTimers]);

  const handleTriggerActivity = useCallback(
    (kind: CoupleActivityKind) => {
      const def = COUPLE_ACTIVITIES.find((a) => a.id === kind);
      if (kind === 'polaroid') {
        setActiveModal('none');
        window.requestAnimationFrame(() => {
          const url = engineRef.current?.capturePolaroidDataUrl() ?? '';
          setPolaroidUrl(url);
          setActiveModal('polaroid');
        });
        if (stateRef.current.roomCode) {
          socketRef.current?.send({
            type: 'activity:trigger',
            id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            activity: kind,
          });
        } else if (def) {
          setHarmonyScore((s) => s + def.points);
        }
        return;
      }

      engineRef.current?.triggerCoupleActivity(kind);
      setActiveModal('none');
      if (stateRef.current.roomCode) {
        socketRef.current?.send({
          type: 'activity:trigger',
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          activity: kind,
        });
      } else if (def) {
        setHarmonyScore((s) => s + def.points);
        showToast(`${def.title} · +${def.points} Đồng điệu`);
      }
    },
    [showToast],
  );

  const handleCycleMood = useCallback(() => {
    const next = nextMood(stateRef.current.moodId);
    setMoodId(next);
    engineRef.current?.setMood(next);
    if (stateRef.current.roomCode) {
      socketRef.current?.send({ type: 'mood:set', mood: next });
    }
  }, []);

  const handleCycleCamera = useCallback(() => {
    const idx = CAMERA_CYCLE.indexOf(stateRef.current.cameraMode);
    const next = CAMERA_CYCLE[(idx + 1) % CAMERA_CYCLE.length];
    setCameraMode(next);
    engineRef.current?.setCameraMode(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = !stateRef.current.muted;
    setMuted(next);
    engineRef.current?.setMuted(next);
  }, []);

  const handleToggleMusic = useCallback(() => {
    const next = !stateRef.current.musicEnabled;
    setMusicEnabled(next);
    engineRef.current?.setMusicEnabled(next);
    showToast(next ? 'Đã bật nhạc nền lãng mạn' : 'Đã tạm tắt nhạc nền');
  }, [showToast]);

  const handleSendReaction = useCallback(
    (kind: ReactionKind) => {
      const id = `rx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (stateRef.current.roomCode) {
        socketRef.current?.send({ type: 'reaction:send', id, kind });
      } else {
        pushReaction(id, stateRef.current.playerName, kind);
      }
    },
    [pushReaction],
  );

  const openTelepathy = useCallback(() => {
    const q = TELEPATHY_QUESTIONS[questionIdxRef.current % TELEPATHY_QUESTIONS.length];
    questionIdxRef.current += 1;
    if (stateRef.current.roomCode) {
      socketRef.current?.send({ type: 'telepathy:start', questionId: q.id });
    } else {
      setTelepathySession({
        id: `local-${Date.now()}`,
        questionId: q.id,
        answers: {},
        revealed: false,
        matched: false,
      });
    }
    setActiveModal('telepathy');
  }, []);

  const closeActiveModal = useCallback(() => {
    const prev = stateRef.current.activeModal;
    setActiveModal('none');
    if (prev === 'chapter' && victoryPendingRef.current && !victoryShownRef.current) {
      victoryPendingRef.current = false;
      victoryShownRef.current = true;
      window.setTimeout(() => setPhase('gameover'), 260);
    }
  }, []);

  const handlePauseToggle = useCallback(() => {
    if (stateRef.current.activeModal !== 'none') {
      closeActiveModal();
      return;
    }
    if (stateRef.current.phase === 'playing') {
      setPhase('paused');
    } else if (stateRef.current.phase === 'paused') {
      setPhase('playing');
    }
  }, [closeActiveModal]);

  const engineCallbacksRef = useRef<EngineCallbacks>({
    onOarStroke: (side, turnDir) => {
      if (stateRef.current.roomCode) {
        socketRef.current?.send({ type: 'oar:stroke', side, power: 1, turnDir });
      }
    },
    onBoatSync: (boat) => {
      if (stateRef.current.roomCode) {
        socketRef.current?.send({ type: 'boat:sync', ...boat });
      }
    },
    onPositionUpdate: (pos) => {
      setBoatPos(pos);
    },
    onOrbitChange: (active) => {
      setOrbitActive(active);
    },
    onFpsUpdate: (fps) => {
      setLiveFps(fps);
    },
    onReelKey: () => {
      handleReelIn();
    },
    onGateReached: (gate) => {
      let newlyCompleted = false;
      setCompletedGates((prev) => {
        if (prev.includes(gate.id)) return prev;
        newlyCompleted = true;
        const next = [...prev, gate.id];
        if (next.length >= LANTERN_GATES.length && !victoryShownRef.current) {
          victoryPendingRef.current = true;
        }
        return next;
      });
      if (stateRef.current.roomCode) {
        socketRef.current?.send({ type: 'gate:collect', gateId: gate.id });
      } else {
        setHarmonyScore((s) => s + 100);
        setSyncStreak((st) => st + 1);
      }
      engineRef.current?.playChapterUnlock();

      const chapter = STORY_CHAPTERS.find((ch) => ch.gateId === gate.id);
      if (chapter) {
        setActiveChapterId(chapter.id);
        setActiveModal('chapter');
        showToast(`${chapter.number}: ${chapter.title} · +100 Đồng điệu`);
      } else {
        showToast(`Đã qua ${gate.label} · +100 Đồng điệu`);
        if (newlyCompleted && victoryPendingRef.current && !victoryShownRef.current) {
          victoryPendingRef.current = false;
          victoryShownRef.current = true;
          window.setTimeout(() => setPhase('gameover'), 500);
        }
      }
    },
    onQuickAction: (action) => {
      if (action === 'pause') handlePauseToggle();
      if (action === 'mute') handleToggleMute();
      if (action === 'music') handleToggleMusic();
      if (action === 'mood') handleCycleMood();
      if (action === 'camera') handleCycleCamera();
      if (action === 'dock') setDockOpen((d) => !d);
      if (action === 'chat') handleToggleChat();
      if (action === 'lantern') setActiveModal('lantern');
      if (action === 'telepathy') openTelepathy();
      if (action === 'fishing') {
        if (stateRef.current.fishingOpen) handleCloseFishing();
        else setFishingOpen(true);
      }
      if (action === 'activities') {
        setActiveModal((m) => (m === 'activities' ? 'none' : 'activities'));
      }
      if (action === 'journal') {
        setActiveModal((m) => (m === 'journal' ? 'none' : 'journal'));
      }
    },
    onReactionHotkey: (idx) => {
      const kind = REACTION_HOTKEYS[idx];
      if (kind) handleSendReaction(kind);
    },
    onStartFromKey: () => {
      setPhase('playing');
    },
  });

  // Mount Three.js engine exactly once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const engine = new LakeSceneEngine(mount, engineCallbacksRef);
    engine.setTargetFps(stateRef.current.targetFps);
    engine.setMode(stateRef.current.phase);
    stateRef.current.visitedCheckIns.forEach((id) => engine.markCheckInVisited(id));
    engineRef.current = engine;
    return () => {
      clearFishingTimers();
      engine.dispose();
      engineRef.current = null;
    };
  }, [clearFishingTimers]);

  // Setup WebSocket client listener once
  useEffect(() => {
    const handleServerMsg = (msg: ServerToClientMessage) => {
      switch (msg.type) {
        case 'room:joined':
          setConnecting(false);
          setRoomError(null);
          setSelfId(msg.selfId);
          setRoomCode(msg.room.code);
          setPlayers(msg.room.players);
          setHarmonyScore(msg.room.harmonyScore);
          setSyncStreak(msg.room.syncStreak);
          setCompletedGates(msg.room.completedGates);
          setStoryChoices(msg.room.storyChoices ?? {});
          setVisitedCheckIns(msg.room.visitedCheckIns ?? []);
          setChatMessages(msg.room.chatMessages ?? []);
          setUnreadChat(0);
          setFishCatches(msg.room.fishCatches ?? []);
          setLanternsCount(msg.room.lanterns.length);
          setMoodId(msg.room.mood);
          setTelepathySession(msg.room.telepathy);
          engineRef.current?.setMood(msg.room.mood);
          engineRef.current?.setPartnerConnected(msg.room.players.length >= 2);
          engineRef.current?.applyRemoteBoat(msg.room.boat);
          msg.room.completedGates.forEach((gid) => engineRef.current?.markGateCompleted(gid));
          (msg.room.visitedCheckIns ?? []).forEach((sid) => engineRef.current?.markCheckInVisited(sid));
          msg.room.lanterns.forEach((l) => engineRef.current?.spawnWishLantern(l));
          setPhase('playing');
          showToast(`Đã vào phòng ${msg.room.code}`);
          break;

        case 'room:error':
          setConnecting(false);
          setRoomError(msg.message);
          break;

        case 'room:updated':
          setPlayers(msg.room.players);
          setHarmonyScore(msg.room.harmonyScore);
          setSyncStreak(msg.room.syncStreak);
          setCompletedGates(msg.room.completedGates);
          setStoryChoices(msg.room.storyChoices ?? {});
          setVisitedCheckIns(msg.room.visitedCheckIns ?? []);
          setChatMessages(msg.room.chatMessages ?? []);
          setUnreadChat(0);
          setFishCatches(msg.room.fishCatches ?? []);
          setLanternsCount(msg.room.lanterns.length);
          engineRef.current?.resetSession();
          victoryPendingRef.current = false;
          victoryShownRef.current = false;
          setPhase('playing');
          break;

        case 'player:joined':
          setPlayers(msg.players);
          engineRef.current?.setPartnerConnected(msg.players.length >= 2);
          showToast(`${msg.player.name} đã lên thuyền cùng bạn!`);
          break;

        case 'player:left':
          setPlayers(msg.players);
          engineRef.current?.setPartnerConnected(msg.players.length >= 2);
          showToast('Người thương tạm rời thuyền.');
          break;

        case 'oar:pulse':
          setSyncStreak(msg.streak);
          setHarmonyScore(msg.harmonyScore);
          if (msg.playerId !== stateRef.current.selfId || msg.syncBonus) {
            engineRef.current?.triggerSyncPulse(msg.side, msg.syncBonus);
          }
          if (msg.syncBonus) {
            showToast(`Chèo đồng điệu ×${msg.streak}!`);
          }
          break;

        case 'boat:state':
          if (msg.fromId !== stateRef.current.selfId) {
            engineRef.current?.applyRemoteBoat(msg.boat);
          }
          break;

        case 'gate:collected':
          setHarmonyScore(msg.harmonyScore);
          setSyncStreak(msg.syncStreak);
          setCompletedGates(msg.completedGates);
          engineRef.current?.markGateCompleted(msg.gateId);
          if (msg.completedGates.length >= LANTERN_GATES.length && !victoryShownRef.current) {
            if (stateRef.current.activeModal === 'chapter') {
              victoryPendingRef.current = true;
            } else {
              victoryShownRef.current = true;
              window.setTimeout(() => setPhase('gameover'), 500);
            }
          }
          break;

        case 'story:updated':
          setStoryChoices(msg.storyChoices);
          setHarmonyScore(msg.harmonyScore);
          break;

        case 'lantern:released':
          setHarmonyScore(msg.harmonyScore);
          setLanternsCount((c) => c + 1);
          engineRef.current?.spawnWishLantern(msg.lantern);
          showToast(`${msg.lantern.authorName}: “${msg.lantern.message}”`);
          break;

        case 'fish:caught':
          setHarmonyScore(msg.harmonyScore);
          setFishCatches((prev) =>
            prev.some((f) => f.id === msg.record.id) ? prev : [...prev, msg.record],
          );
          if (msg.record.caughtBy !== stateRef.current.playerName) {
            showToast(`${msg.record.caughtBy} vừa câu được ${msg.record.speciesName}!`);
          }
          break;

        case 'fish:released':
          setHarmonyScore(msg.harmonyScore);
          setFishCatches(msg.fishCatches);
          engineRef.current?.playReactionChime(1);
          showToast('Đã thả cá về hồ cầu may · +25 Đồng điệu');
          break;

        case 'checkin:updated': {
          setVisitedCheckIns(msg.visitedCheckIns);
          setHarmonyScore(msg.harmonyScore);
          engineRef.current?.markCheckInVisited(msg.spotId);
          const spot = CHECKIN_SPOTS.find((s) => s.id === msg.spotId);
          if (spot) {
            showToast(`${msg.byName} đã check-in ${spot.name} · +${spot.points}`);
          }
          break;
        }

        case 'chat:message':
          setChatMessages((prev) =>
            prev.some((m) => m.id === msg.message.id)
              ? prev
              : [...prev.slice(-79), msg.message],
          );
          if (msg.message.senderId !== stateRef.current.selfId) {
            engineRef.current?.playReactionChime(0);
            if (!stateRef.current.chatOpen) {
              setUnreadChat((c) => c + 1);
              showToast(`${msg.message.senderName}: ${msg.message.text}`);
            }
          }
          break;

        case 'activity:received': {
          setHarmonyScore(msg.harmonyScore);
          const def = COUPLE_ACTIVITIES.find((a) => a.id === msg.activity);
          if (msg.fromId !== stateRef.current.selfId && msg.activity !== 'polaroid') {
            engineRef.current?.triggerCoupleActivity(msg.activity);
          }
          if (def) {
            showToast(`${msg.fromName} · ${def.title}`);
          }
          break;
        }

        case 'telepathy:updated':
          setTelepathySession(msg.telepathy);
          setHarmonyScore(msg.harmonyScore);
          setActiveModal((m) => (m === 'none' ? 'telepathy' : m));
          break;

        case 'reaction:received':
          pushReaction(msg.id, msg.fromName, msg.kind);
          break;

        case 'mood:changed':
          setMoodId(msg.mood);
          engineRef.current?.setMood(msg.mood);
          break;
      }
    };

    const client = new CoupleSocketClient(handleServerMsg, () => {});
    socketRef.current = client;

    return () => {
      client.disconnect();
      socketRef.current = null;
    };
  }, [pushReaction, showToast]);

  const handleCreateRoom = async (rawName: string) => {
    const cleanName = sanitizeDisplayName(rawName, 'Người thương 1');
    setPlayerName(cleanName);
    setRoomError(null);
    setConnecting(true);
    try {
      await socketRef.current?.connect();
      socketRef.current?.send({ type: 'room:create', name: cleanName });
    } catch {
      setConnecting(false);
      setRoomError('Không kết nối được máy chủ phòng đôi.');
    }
  };

  const handleJoinRoom = async (code: string, rawName: string) => {
    const cleanName = sanitizeDisplayName(rawName, 'Người thương 2');
    setPlayerName(cleanName);
    setRoomError(null);
    setConnecting(true);
    try {
      await socketRef.current?.connect();
      socketRef.current?.send({ type: 'room:join', code, name: cleanName });
    } catch {
      setConnecting(false);
      setRoomError('Không kết nối được máy chủ phòng đôi.');
    }
  };

  const handleLeaveRoom = () => {
    socketRef.current?.send({ type: 'room:leave' });
    setRoomCode(null);
    setPlayers([]);
    engineRef.current?.setPartnerConnected(false);
    setActiveModal('none');
  };

  const handleCopyRoom = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopiedRoom(true);
    window.setTimeout(() => setCopiedRoom(false), 1800);
  };

  const handleReleaseLantern = (message: string, hue: number) => {
    const pos = engineRef.current?.getBoatPosition() || { x: 0, z: 14 };
    const id = `ltn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    if (roomCode) {
      socketRef.current?.send({
        type: 'lantern:release',
        id,
        message,
        x: pos.x,
        z: pos.z - 2.6,
        hue,
      });
    } else {
      const lantern = {
        id,
        authorName: playerName,
        message,
        x: pos.x,
        z: pos.z - 2.6,
        y: 1.5,
        hue,
        createdAt: Date.now(),
      };
      engineRef.current?.spawnWishLantern(lantern);
      setLanternsCount((c) => c + 1);
      setHarmonyScore((s) => s + 60);
      showToast(`Đã thả đèn: “${message}”`);
    }
    setActiveModal('none');
  };

  const handleSelectStoryChoice = (chapterId: string, choiceIndex: number) => {
    const alreadyChosen = typeof storyChoices[chapterId] === 'number';
    if (roomCode) {
      socketRef.current?.send({ type: 'story:choose', chapterId, choiceIndex });
      setStoryChoices((prev) => ({ ...prev, [chapterId]: choiceIndex }));
    } else {
      setStoryChoices((prev) => ({ ...prev, [chapterId]: choiceIndex }));
      if (!alreadyChosen) {
        setHarmonyScore((s) => s + 80);
      }
    }
    const ch = STORY_CHAPTERS.find((c) => c.id === chapterId);
    const chosen = ch?.choices[choiceIndex];
    if (chosen) {
      showToast(`Đã lưu kỷ vật: ${chosen.keepsake}${alreadyChosen ? '' : ' · +80 Đồng điệu'}`);
    }
  };

  const handleSelectTelepathyAnswer = (choiceIndex: number) => {
    if (!telepathySession) return;
    if (roomCode) {
      socketRef.current?.send({
        type: 'telepathy:answer',
        sessionId: telepathySession.id,
        choiceIndex,
      });
    } else {
      const nextAnswers = { ...telepathySession.answers, [selfId]: choiceIndex };
      const res = evaluateTelepathyAnswers([selfId], nextAnswers);
      setTelepathySession({
        ...telepathySession,
        answers: nextAnswers,
        revealed: res.revealed,
        matched: res.matched,
      });
      setHarmonyScore((s) => s + res.bonusPoints);
    }
  };

  const handleRestart = () => {
    victoryPendingRef.current = false;
    victoryShownRef.current = false;
    setHarmonyScore(0);
    setSyncStreak(0);
    setCompletedGates([]);
    setVisitedCheckIns([]);
    setStoryChoices({});
    setFishCatches([]);
    setChatMessages([]);
    setUnreadChat(0);
    handleCloseFishing();
    setActiveChapterId(null);
    setActiveModal('none');
    engineRef.current?.resetSession();
    if (roomCode) {
      socketRef.current?.send({ type: 'session:reset' });
    }
    setPhase('playing');
  };

  const partnerName = players.find((p) => p.id !== selfId)?.name ?? null;
  const currentRegion = findRegionForPosition(boatPos.x, boatPos.z);
  const nextGate = findNearestUncompletedGate(boatPos.x, boatPos.z, completedGates);
  const nearbyCheckIn = findNearbyCheckIn(boatPos.x, boatPos.z)?.spot ?? null;
  const activeChapter = activeChapterId
    ? STORY_CHAPTERS.find((c) => c.id === activeChapterId) ?? null
    : null;
  const unlockedChaptersCount = STORY_CHAPTERS.filter((ch) =>
    completedGates.includes(ch.gateId),
  ).length;

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e1522]">
      {/* Isolated WebGL canvas container (mounted once, never torn down by HUD state) */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />

      {phase === 'title' && (
        <TitleOverlay
          onStartSolo={() => setPhase('playing')}
          onOpenRoomModal={() => {
            setRoomError(null);
            setActiveModal('room');
          }}
          roomCode={roomCode}
          playerCount={players.length}
        />
      )}

      {phase === 'playing' && (
        <GameHud
          harmonyScore={harmonyScore}
          completedGates={completedGates}
          totalGatesCount={LANTERN_GATES.length}
          lanternsCount={lanternsCount}
          unlockedCount={unlockedChaptersCount}
          syncStreak={syncStreak}
          roomCode={roomCode}
          playerCount={players.length || 1}
          partnerName={partnerName}
          moodId={moodId}
          cameraMode={cameraMode}
          targetFps={targetFps}
          muted={muted}
          musicEnabled={musicEnabled}
          dockOpen={dockOpen}
          fishingActive={fishingOpen}
          chatOpen={chatOpen}
          unreadChat={unreadChat}
          orbitActive={orbitActive}
          visitedCheckIns={visitedCheckIns}
          nearbyCheckIn={nearbyCheckIn}
          toastText={toastText}
          reactions={reactions}
          copiedRoom={copiedRoom}
          boatPos={boatPos}
          nextGate={nextGate}
          currentRegionName={currentRegion.name}
          onCopyRoom={handleCopyRoom}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onCycleMood={handleCycleMood}
          onCycleFps={handleCycleFps}
          onPause={() => setPhase('paused')}
          onToggleDock={() => setDockOpen((d) => !d)}
          onToggleChat={handleToggleChat}
          onCheckIn={handleCheckInSpot}
          onResetOrbit={handleResetOrbit}
          onOpenLantern={() => setActiveModal('lantern')}
          onOpenFishing={() => {
            if (fishingOpen) handleCloseFishing();
            else setFishingOpen(true);
          }}
          onOpenActivities={() => setActiveModal('activities')}
          onOpenTelepathy={openTelepathy}
          onOpenJournal={() => setActiveModal('journal')}
          onOpenRoom={() => {
            setRoomError(null);
            setActiveModal('room');
          }}
          onCycleCamera={handleCycleCamera}
          onSendReaction={handleSendReaction}
        />
      )}

      {phase === 'playing' && chatOpen && activeModal === 'none' && (
        <ChatDrawer
          messages={chatMessages}
          selfId={selfId}
          partnerConnected={players.length >= 2}
          onSend={handleSendChat}
          onClose={() => setChatOpen(false)}
        />
      )}

      {phase === 'playing' && fishingOpen && activeModal === 'none' && (
        <FishingWidget
          phase={fishingPhase}
          regionName={currentRegion.name}
          lastCatch={lastCatch}
          catches={fishCatches}
          onCast={handleStartCast}
          onReel={handleReelIn}
          onReleaseFish={handleReleaseFish}
          onClose={handleCloseFishing}
        />
      )}

      {activeModal === 'room' && (
        <RoomModal
          initialName={playerName}
          roomCode={roomCode}
          players={players}
          error={roomError}
          connecting={connecting}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onLeaveRoom={handleLeaveRoom}
          onCopyCode={handleCopyRoom}
          onClose={closeActiveModal}
        />
      )}

      {activeModal === 'lantern' && (
        <LanternModal
          onSubmit={handleReleaseLantern}
          onClose={closeActiveModal}
        />
      )}

      {activeModal === 'telepathy' && telepathySession && (
        <TelepathyModal
          session={telepathySession}
          selfId={selfId}
          onlineCount={roomCode ? players.length : 1}
          onSelectAnswer={handleSelectTelepathyAnswer}
          onNextQuestion={openTelepathy}
          onClose={closeActiveModal}
        />
      )}

      {activeModal === 'chapter' && activeChapter && (
        <ChapterModal
          chapter={activeChapter}
          selectedChoice={storyChoices[activeChapter.id]}
          onChoose={(idx) => handleSelectStoryChoice(activeChapter.id, idx)}
          onClose={closeActiveModal}
        />
      )}

      {activeModal === 'journal' && (
        <JournalModal
          completedGates={completedGates}
          visitedCheckIns={visitedCheckIns}
          boatPos={boatPos}
          storyChoices={storyChoices}
          onSelectChapter={(chapterId) => {
            setActiveChapterId(chapterId);
            setActiveModal('chapter');
          }}
          onClose={closeActiveModal}
        />
      )}

      {activeModal === 'activities' && (
        <ActivitiesModal
          onTrigger={handleTriggerActivity}
          onClose={closeActiveModal}
        />
      )}

      {activeModal === 'polaroid' && (
        <PolaroidModal
          imageUrl={polaroidUrl}
          coupleLabel={partnerName ? `${playerName} & ${partnerName}` : playerName}
          regionName={currentRegion.name}
          onClose={closeActiveModal}
        />
      )}

      {phase === 'paused' && (
        <PauseModal
          targetFps={targetFps}
          liveFps={liveFps}
          onSelectFps={handleSelectFps}
          onResume={() => setPhase('playing')}
          onCycleMood={handleCycleMood}
          onRestart={handleRestart}
          onBackToTitle={() => {
            setActiveModal('none');
            setPhase('title');
          }}
        />
      )}

      {phase === 'gameover' && (
        <VictoryModal
          harmonyScore={harmonyScore}
          lanternsCount={lanternsCount}
          gatesCount={completedGates.length}
          totalGates={LANTERN_GATES.length}
          onRestart={handleRestart}
          onKeepExploring={() => setPhase('playing')}
        />
      )}
    </main>
  );
}
