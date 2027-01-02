import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  ChapterMessageCard,
  ChatDrawer,
  FishingWidget,
  LanternModal,
  NpcDialogueCard,
  PauseModal,
  PolaroidModal,
  RoomModal,
  TelepathyModal,
  UnifiedHubBox,
  VictoryModal,
  type HubTab,
} from './components/GameModals';
import { TitleOverlay } from './components/TitleOverlay';
import { CoupleSocketClient } from './game/network';
import type {
  AutoSavePayload,
  AvatarCustomization,
  ChatMessage,
  CoupleActivityKind,
  CreatureBondState,
  FishCatchRecord,
  JoystickSettings,
  MinigameId,
  NpcState,
  PlayerIdentity,
  ReactionKind,
  RomanticTripId,
  SeasonId,
  ServerToClientMessage,
  SmartContextAction,
  TargetFps,
  TelepathySession,
  TimeMoodId,
  TraversalMode,
} from './game/protocol';
import {
  CHECKIN_SPOTS,
  COUPLE_ACTIVITIES,
  DEFAULT_AVATAR_CUSTOMIZATION,
  DEFAULT_JOYSTICK_SETTINGS,
  LAKE_NPCS,
  LANTERN_GATES,
  LOVE_CREATURES,
  ROMANTIC_TRIPS,
  SEASON_FESTIVALS,
  SLALOM_BUOYS,
  STAMINA_MAX,
  STORY_CHAPTERS,
  TELEPATHY_QUESTIONS,
  clampTargetFps,
  createInitialCreatureBonds,
  createInitialNpcStates,
  evaluateTelepathyAnswers,
  findNearbyCheckIn,
  findNearestUncompletedGate,
  findRegionForPosition,
  giveGiftToNpc,
  interactCreature,
  nextMood,
  nextTargetFps,
  respondToNpcRomanticPrompt,
  rollCatchFish,
  sanitizeChatMessage,
  sanitizeDisplayName,
  talkToNpc,
  type BoatRecipeDef,
  type CheckInSpot,
} from './game/rules';
import {
  LakeSceneEngine,
  type CameraMode,
  type EngineCallbacks,
  type FishingVisualState,
  type InteractTargetInfo,
} from './three/LakeSceneEngine';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
type ActiveModal =
  | 'none'
  | 'room'
  | 'lantern'
  | 'telepathy'
  | 'hub'
  | 'polaroid';

interface FloatingReaction {
  id: string;
  sender: string;
  kind: ReactionKind;
}

const CAMERA_CYCLE: CameraMode[] = ['firstPerson', 'chase', 'romantic', 'aerial'];
const REACTION_HOTKEYS: ReactionKind[] = ['heart', 'spark', 'kiss'];
const FPS_STORAGE_KEY = 'hoanghondoi_fps';
const MOBILE_STORAGE_KEY = 'hoanghondoi_mobile';
const CHAT_STORAGE_KEY = 'hoanghondoi_chat';
const CHECKINS_STORAGE_KEY = 'hoanghondoi_checkins';
const FISH_STORAGE_KEY = 'hoanghondoi_fish';
const AUTO_SAVE_KEY = 'hoanghondoi_autosave_v2';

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

  const initialSaveRef = useRef<AutoSavePayload | null>(null);
  if (initialSaveRef.current === null) {
    initialSaveRef.current = loadJsonStorage<AutoSavePayload | null>(AUTO_SAVE_KEY, null);
  }
  const savedState = initialSaveRef.current;

  const [phase, setPhase] = useState<GamePhase>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [hubTab, setHubTab] = useState<HubTab>('activities');
  const [moodId, setMoodId] = useState<TimeMoodId>(() => savedState?.moodId ?? 'sunset');
  const [seasonId, setSeasonId] = useState<SeasonId>(() => savedState?.seasonId ?? 'spring');
  const [cameraMode, setCameraMode] = useState<CameraMode>('firstPerson');
  const [targetFps, setTargetFps] = useState<TargetFps>(() => {
    try {
      return clampTargetFps(window.localStorage.getItem(FPS_STORAGE_KEY));
    } catch {
      return 60;
    }
  });
  const [mobileMode, setMobileMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(MOBILE_STORAGE_KEY);
      if (saved === '1') return true;
      if (saved === '0') return false;
      return window.innerWidth < 768;
    } catch {
      return false;
    }
  });
  const [liveFps, setLiveFps] = useState<number>(60);
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [orbitActive, setOrbitActive] = useState(false);
  const [isSleeping, setIsSleeping] = useState(false);
  const [stamina, setStamina] = useState<number>(() => savedState?.stamina ?? STAMINA_MAX);
  const [traversalMode, setTraversalMode] = useState<TraversalMode>('boat');
  const [smartContext, setSmartContext] = useState<SmartContextAction>({
    kind: 'swim',
    label: 'Xuống nước bơi',
  });
  const [autoSteerSpot, setAutoSteerSpot] = useState<CheckInSpot | null>(null);

  const [avatarCustom, setAvatarCustom] = useState<AvatarCustomization>(
    () => savedState?.avatarCustom ?? DEFAULT_AVATAR_CUSTOMIZATION,
  );
  const [joystickSettings, setJoystickSettings] = useState<JoystickSettings>(
    () => savedState?.joystickSettings ?? DEFAULT_JOYSTICK_SETTINGS,
  );
  const [creatureBonds, setCreatureBonds] = useState<Record<string, CreatureBondState>>(() => ({
    ...createInitialCreatureBonds(),
    ...(savedState?.creatureBonds ?? {}),
  }));
  const [npcStates, setNpcStates] = useState<Record<string, NpcState>>(() => ({
    ...createInitialNpcStates(),
    ...(savedState?.npcStates ?? {}),
  }));
  const [activeTripId, setActiveTripId] = useState<RomanticTripId | null>(null);
  const [duoFishingActive, setDuoFishingActive] = useState(false);
  const [slalomState, setSlalomState] = useState<{
    active: boolean;
    passed: number;
    total: number;
    startAt: number;
    elapsedSec: number;
  } | null>(null);
  const [focusedCreatureId, setFocusedCreatureId] = useState<string | null>(null);
  const [activeNpcCard, setActiveNpcCard] = useState<{ npcId: string; reply: string | null } | null>(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [unreadChat, setUnreadChat] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    loadJsonStorage<ChatMessage[]>(CHAT_STORAGE_KEY, []),
  );
  const [visitedCheckIns, setVisitedCheckIns] = useState<string[]>(() =>
    savedState?.visitedCheckIns ?? loadJsonStorage<string[]>(CHECKINS_STORAGE_KEY, []),
  );

  const [fishingOpen, setFishingOpen] = useState(false);
  const [fishingPhase, setFishingPhase] = useState<FishingVisualState>('idle');
  const [fishCatches, setFishCatches] = useState<FishCatchRecord[]>(() =>
    savedState?.fishCatches ?? loadJsonStorage<FishCatchRecord[]>(FISH_STORAGE_KEY, []),
  );
  const [lastCatch, setLastCatch] = useState<FishCatchRecord | null>(null);
  const [polaroidUrl, setPolaroidUrl] = useState('');
  const gatheredSpotIdsRef = useRef<Set<string>>(new Set());
  const fishingTimerRef = useRef<number>(0);

  const [harmonyScore, setHarmonyScore] = useState<number>(() => savedState?.harmonyScore ?? 0);
  const [syncStreak, setSyncStreak] = useState(0);
  const [completedGates, setCompletedGates] = useState<string[]>(() => savedState?.completedGates ?? []);
  const [storyChoices, setStoryChoices] = useState<Record<string, number>>(
    () => savedState?.storyChoices ?? {},
  );
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [lanternsCount, setLanternsCount] = useState<number>(() => savedState?.lanternsCount ?? 0);
  const [boatPos, setBoatPos] = useState({ x: 0, z: 14, heading: 0 });

  const [selfId, setSelfId] = useState('solo-player');
  const [playerName, setPlayerName] = useState(() => savedState?.playerName ?? 'Minh Anh');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [players, setPlayers] = useState<PlayerIdentity[]>([]);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [copiedRoom, setCopiedRoom] = useState(false);

  const [toastText, setToastText] = useState<string | null>(null);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [telepathySession, setTelepathySession] = useState<TelepathySession | null>(null);
  const [interactTarget, setInteractTarget] = useState<InteractTargetInfo | null>(null);
  const [seatedProp, setSeatedProp] = useState<'bench' | 'swing' | null>(null);
  const questionIdxRef = useRef(0);
  const victoryPendingRef = useRef(false);
  const victoryShownRef = useRef(false);
  const exhaustedToastCooldownRef = useRef(0);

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
    seasonId,
    cameraMode,
    targetFps,
    muted,
    musicEnabled,
    dockOpen,
    chatOpen,
    fishingOpen,
    fishingPhase,
    duoFishingActive,
    stamina,
    traversalMode,
    smartContext,
    boatPos,
    roomCode,
    selfId,
    playerName,
    completedGates,
    visitedCheckIns,
    storyChoices,
    fishCatches,
    lanternsCount,
    harmonyScore,
    activeModal,
    creatureBonds,
    npcStates,
    avatarCustom,
    joystickSettings,
  });
  stateRef.current = {
    phase,
    moodId,
    seasonId,
    cameraMode,
    targetFps,
    muted,
    musicEnabled,
    dockOpen,
    chatOpen,
    fishingOpen,
    fishingPhase,
    duoFishingActive,
    stamina,
    traversalMode,
    smartContext,
    boatPos,
    roomCode,
    selfId,
    playerName,
    completedGates,
    visitedCheckIns,
    storyChoices,
    fishCatches,
    lanternsCount,
    harmonyScore,
    activeModal,
    creatureBonds,
    npcStates,
    avatarCustom,
    joystickSettings,
  };

  // Auto-save progress (sleep, check-in, boat boarding, NPC, creatures, gates, customization)
  const persistAutoSave = useCallback(() => {
    if (stateRef.current.roomCode) return;
    const s = stateRef.current;
    const payload: AutoSavePayload = {
      version: 2,
      playerName: s.playerName,
      harmonyScore: s.harmonyScore,
      stamina: Math.round(s.stamina),
      visitedCheckIns: s.visitedCheckIns,
      completedGates: s.completedGates,
      storyChoices: s.storyChoices,
      fishCatches: s.fishCatches.slice(-50),
      lanternsCount: s.lanternsCount,
      moodId: s.moodId,
      seasonId: s.seasonId,
      creatureBonds: s.creatureBonds,
      npcStates: s.npcStates,
      avatarCustom: s.avatarCustom,
      joystickSettings: s.joystickSettings,
      savedAt: Date.now(),
    };
    try {
      window.localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    persistAutoSave();
  }, [
    harmonyScore,
    visitedCheckIns,
    completedGates,
    storyChoices,
    lanternsCount,
    moodId,
    seasonId,
    creatureBonds,
    npcStates,
    avatarCustom,
    joystickSettings,
    isSleeping,
    traversalMode,
    persistAutoSave,
  ]);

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

  useEffect(() => {
    if (!slalomState?.active) return;
    const id = window.setInterval(() => {
      setSlalomState((prev) =>
        prev && prev.active ? { ...prev, elapsedSec: (Date.now() - prev.startAt) / 1000 } : prev,
      );
    }, 100);
    return () => window.clearInterval(id);
  }, [slalomState?.active]);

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

  const handleToggleMobileMode = useCallback(() => {
    setMobileMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(MOBILE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      if (!next) {
        engineRef.current?.setTouchInput({ forward: 0, turn: 0, boost: false });
      }
      showToast(next ? 'Đã bật chế độ điện thoại' : 'Đã chuyển sang chế độ máy tính');
      return next;
    });
  }, [showToast]);

  const openHub = useCallback((tab: HubTab = 'activities') => {
    setHubTab(tab);
    setActiveModal('hub');
  }, []);

  const handleNavigateToSpot = useCallback(
    (spot: CheckInSpot) => {
      setAutoSteerSpot(spot);
      engineRef.current?.setAutoSteerTarget({ x: spot.x, z: spot.z });
      showToast(`Đang tự lái thuyền tới ${spot.name}`);
    },
    [showToast],
  );

  const handleCancelAutoSteer = useCallback(() => {
    setAutoSteerSpot(null);
    engineRef.current?.setAutoSteerTarget(null);
  }, []);

  const handleTouchInput = useCallback(
    (input: { forward: number; turn: number; boost?: boolean; dive?: boolean; surface?: boolean }) => {
      engineRef.current?.setTouchInput(input);
    },
    [],
  );

  const handleSelectSeason = useCallback(
    (next: SeasonId) => {
      setSeasonId(next);
      engineRef.current?.setSeason(next);
      const def = SEASON_FESTIVALS.find((s) => s.id === next);
      if (def) {
        setMoodId(def.preferredMood);
        engineRef.current?.setMood(def.preferredMood);
        showToast(`${def.name} · ${def.festivalTitle}`);
      }
      engineRef.current?.playReactionChime(1);
    },
    [showToast],
  );

  const handleCycleSeason = useCallback(() => {
    const order: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
    const idx = order.indexOf(stateRef.current.seasonId);
    handleSelectSeason(order[(idx + 1) % order.length]);
  }, [handleSelectSeason]);

  const handleSelectTrip = useCallback(
    (tripId: RomanticTripId) => {
      const trip = ROMANTIC_TRIPS.find((t) => t.id === tripId);
      if (!trip) return;
      setActiveTripId(trip.id);
      setMoodId(trip.mood);
      engineRef.current?.setMood(trip.mood);
      engineRef.current?.setBioluminescence(trip.bioluminescence);
      engineRef.current?.requestTraversal('board');
      engineRef.current?.setAutoSteerTarget({ x: trip.destination.x, z: trip.destination.z });
      setAutoSteerSpot({
        id: trip.id,
        name: trip.destination.name,
        regionId: 'lotus_bay',
        regionName: trip.title,
        x: trip.destination.x,
        z: trip.destination.z,
        radius: 10,
        caption: trip.subtitle,
        points: trip.rewardPoints,
        kind: 'sunset_pier',
      });
      setHarmonyScore((s) => s + 35);
      showToast(`Khởi hành: ${trip.title}!`);
    },
    [showToast],
  );

  const handleTraversalAction = useCallback(
    (target: 'board' | 'disembark' | 'swim' | 'dive' | 'surface' | 'toggle') => {
      engineRef.current?.requestTraversal(target);
    },
    [],
  );

  const handleMicroExpression = useCallback(
    (kind: 'yawn' | 'stretch' | 'blush') => {
      engineRef.current?.triggerMicroExpression(kind);
      const label = kind === 'yawn' ? 'Ngáp nhẹ' : kind === 'stretch' ? 'Vươn vai thư giãn' : 'Khẽ đỏ mặt';
      showToast(label);
    },
    [showToast],
  );

  const handleChangeAvatar = useCallback((next: AvatarCustomization) => {
    setAvatarCustom(next);
    engineRef.current?.setAvatarCustomization(next);
  }, []);

  const handleInteractCreature = useCallback(
    (creatureId: string, action: 'pet' | 'feed', giftId?: string) => {
      const def = LOVE_CREATURES.find((c) => c.id === creatureId);
      if (!def) return;
      const prevBond = stateRef.current.creatureBonds[creatureId] ?? {
        creatureId,
        affinity: 10,
        fedCount: 0,
        petCount: 0,
        unlockedAnim: false,
        isCompanion: false,
        lastGiftAt: 0,
      };
      const res = interactCreature(prevBond, def, action, giftId);
      setCreatureBonds((prev) => ({ ...prev, [creatureId]: res.nextBond }));
      setHarmonyScore((s) => s + res.harmonyBonus);
      engineRef.current?.triggerCreatureReaction(creatureId, res.reactionKind);
      showToast(res.message);
    },
    [showToast],
  );

  const handleToggleCompanion = useCallback(
    (creatureId: string) => {
      const def = LOVE_CREATURES.find((c) => c.id === creatureId);
      setCreatureBonds((prev) => {
        const cur = prev[creatureId];
        const nextComp = !cur?.isCompanion;
        const updated: Record<string, CreatureBondState> = {};
        for (const [k, v] of Object.entries(prev)) {
          updated[k] = { ...v, isCompanion: k === creatureId ? nextComp : false };
        }
        engineRef.current?.setCompanionCreature(nextComp ? creatureId : null);
        if (def) {
          showToast(
            nextComp ? `${def.name} sẽ đồng hành cùng hai bạn!` : `${def.name} đã trở về nơi ở.`,
          );
        }
        return updated;
      });
    },
    [showToast],
  );

  const handleTalkNpc = useCallback(
    (npcId: string) => {
      const npc = LAKE_NPCS.find((n) => n.id === npcId);
      if (!npc) return;
      const cur = stateRef.current.npcStates[npcId] ?? createInitialNpcStates()[npcId];
      const res = talkToNpc(cur, npc, {
        moodId: stateRef.current.moodId,
        seasonId: stateRef.current.seasonId,
        stamina: stateRef.current.stamina,
        fishCount: stateRef.current.fishCatches.length,
        visitedCount: stateRef.current.visitedCheckIns.length,
      });
      setNpcStates((prev) => ({ ...prev, [npcId]: res.nextState }));
      setHarmonyScore((s) => s + res.harmonyBonus);
      setActiveNpcCard({ npcId, reply: res.reply });
      engineRef.current?.triggerNpcWave(npcId);
      engineRef.current?.playReactionChime(0);
    },
    [],
  );

  const handleGiftNpc = useCallback(
    (npcId: string, giftId: string) => {
      const npc = LAKE_NPCS.find((n) => n.id === npcId);
      if (!npc) return;
      const cur = stateRef.current.npcStates[npcId] ?? createInitialNpcStates()[npcId];
      const res = giveGiftToNpc(cur, npc, giftId);
      setNpcStates((prev) => ({ ...prev, [npcId]: res.nextState }));
      setHarmonyScore((s) => s + res.harmonyBonus);
      setActiveNpcCard({ npcId, reply: res.reply });
      engineRef.current?.triggerNpcWave(npcId);
      showToast(res.reply);
    },
    [showToast],
  );

  const handleCoopNpc = useCallback(
    (npcId: string) => {
      const npc = LAKE_NPCS.find((n) => n.id === npcId);
      if (!npc) return;
      setNpcStates((prev) => {
        const cur = prev[npcId];
        if (!cur || cur.coopCompleted) return prev;
        return {
          ...prev,
          [npcId]: {
            ...cur,
            coopCompleted: true,
            affinity: Math.min(100, cur.affinity + 18),
            goalProgress: Math.min(100, cur.goalProgress + 25),
            memories: [...cur.memories, `Cùng làm: ${npc.coopTaskLabel}`].slice(-6),
          },
        };
      });
      setHarmonyScore((s) => s + npc.coopReward);
      engineRef.current?.triggerNpcWave(npcId);
      engineRef.current?.playChapterUnlock();
      const reply = `Hoàn thành cùng ${npc.name}: ${npc.coopTaskLabel}! (+${npc.coopReward} Đồng điệu)`;
      setActiveNpcCard({ npcId, reply });
      showToast(reply);
    },
    [showToast],
  );

  const handleInviteNpc = useCallback(
    (npcId: string) => {
      const npc = LAKE_NPCS.find((n) => n.id === npcId);
      if (!npc) return;
      setNpcStates((prev) => {
        const cur = prev[npcId];
        if (!cur) return prev;
        return {
          ...prev,
          [npcId]: {
            ...cur,
            invited: true,
            affinity: Math.min(100, cur.affinity + 6),
          },
        };
      });
      engineRef.current?.triggerNpcWave(npcId);
      const reply = `${npc.name} vui vẻ nhận lời mời tham dự tiệc hoa đăng cuối tuần cùng hai bạn!`;
      setActiveNpcCard({ npcId, reply });
      showToast(reply);
    },
    [showToast],
  );

  const handleRespondNpcRomance = useCallback(
    (npcId: string, accept: boolean) => {
      const npc = LAKE_NPCS.find((n) => n.id === npcId);
      if (!npc) return;
      const cur = stateRef.current.npcStates[npcId] ?? createInitialNpcStates()[npcId];
      const res = respondToNpcRomanticPrompt(cur, npc, accept);
      setNpcStates((prev) => ({ ...prev, [npcId]: res.nextState }));
      if (res.harmonyBonus > 0) {
        setHarmonyScore((s) => s + res.harmonyBonus);
      }
      if (accept) {
        engineRef.current?.triggerMicroExpression('blush');
      }
      setActiveNpcCard({ npcId, reply: res.reply });
      showToast(res.reply);
    },
    [showToast],
  );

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
    const duoBonus = stateRef.current.duoFishingActive ? 40 : 0;
    const record: FishCatchRecord = {
      id: `fish-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      speciesId: species.id,
      speciesName: species.name,
      rarity: species.rarity,
      weightKg,
      quote: species.quote,
      caughtBy: stateRef.current.playerName,
      regionName: region.name,
      points: species.points + duoBonus,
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
    showToast(
      `Câu được ${record.speciesName} (${record.weightKg.toFixed(2)} kg) · +${record.points}${duoBonus ? ' (Thưởng đôi)' : ''}`,
    );
  }, [clearFishingTimers, showToast]);

  const handleStartMinigame = useCallback(
    (id: MinigameId) => {
      if (id === 'slalom') {
        engineRef.current?.requestTraversal('board');
        engineRef.current?.setSlalomActive(true);
        setSlalomState({
          active: true,
          passed: 0,
          total: SLALOM_BUOYS.length,
          startAt: Date.now(),
          elapsedSec: 0,
        });
        showToast('Bắt đầu đua thuyền vượt 8 cổng phao vàng!');
      } else {
        setDuoFishingActive((prev) => {
          const next = !prev;
          if (next) handleStartCast();
          showToast(next ? 'Đã bật thử thách Câu Cá Đôi (+40 điểm mỗi lần câu)!' : 'Đã tắt Câu Cá Đôi');
          return next;
        });
      }
    },
    [handleStartCast, showToast],
  );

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
      if (kind === 'cook_meal') {
        openHub('cooking');
        return;
      }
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
    [openHub, showToast],
  );

  const handleCookMeal = useCallback(
    (recipe: BoatRecipeDef, fishId?: string) => {
      const bonus = fishId ? 30 : 0;
      const total = recipe.points + bonus;
      engineRef.current?.triggerCoupleActivity('cook_meal');
      setActiveModal('none');
      if (stateRef.current.roomCode) {
        socketRef.current?.send({
          type: 'activity:trigger',
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          activity: 'cook_meal',
        });
      } else {
        setHarmonyScore((s) => s + total);
      }
      showToast(`${recipe.name} · ${recipe.aromaNote} (+${total} Đồng điệu)`);
    },
    [showToast],
  );

  const handleToggleSleep = useCallback(() => {
    if (isSleeping) {
      engineRef.current?.setSleeping(false);
      showToast('Hai bạn đã ngồi dậy đón gió hồ');
      return;
    }
    handleTriggerActivity('nap_together');
  }, [handleTriggerActivity, isSleeping, showToast]);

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

  const closeChapterCard = useCallback(() => {
    setActiveChapterId(null);
    if (victoryPendingRef.current && !victoryShownRef.current) {
      victoryPendingRef.current = false;
      victoryShownRef.current = true;
      window.setTimeout(() => setPhase('gameover'), 260);
    }
  }, []);

  const closeActiveModal = useCallback(() => {
    setActiveModal('none');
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

  const handleSmartContextAction = useCallback(() => {
    const act = stateRef.current.smartContext;
    if (act.kind === 'talk_npc' && act.targetId) {
      handleTalkNpc(act.targetId);
      return;
    }
    if (act.kind === 'checkin' && act.targetId) {
      handleCheckInSpot(act.targetId);
      return;
    }
    if (act.kind === 'pet_creature' && act.targetId) {
      handleInteractCreature(act.targetId, 'pet');
      return;
    }
    if (act.kind === 'board_boat') {
      engineRef.current?.requestTraversal('board');
      return;
    }
    if (act.kind === 'disembark') {
      engineRef.current?.requestTraversal('disembark');
      return;
    }
    if (act.kind === 'swim') {
      engineRef.current?.requestTraversal('swim');
      return;
    }
    if (act.kind === 'dive') {
      engineRef.current?.requestTraversal('dive');
      return;
    }
    if (act.kind === 'surface') {
      engineRef.current?.requestTraversal('surface');
      return;
    }
    handleToggleSleep();
  }, [handleCheckInSpot, handleInteractCreature, handleTalkNpc, handleToggleSleep]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stateRef.current.phase !== 'playing' || stateRef.current.activeModal !== 'none') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key.toLowerCase() === 'q') {
        e.preventDefault();
        handleSmartContextAction();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSmartContextAction]);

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
    onTraversalChange: (mode) => {
      setTraversalMode(mode);
      if (mode === 'boat') persistAutoSave();
      const labels: Record<TraversalMode, string> = {
        boat: 'Đã lên thuyền đôi',
        land: 'Đang dạo bước trên đảo',
        swim: 'Đang bơi giữa làn nước mát',
        dive: 'Đang lặn ngắm đáy hồ lung linh',
      };
      showToast(labels[mode]);
    },
    onStaminaUpdate: (value, exhausted) => {
      setStamina(value);
      if (exhausted && Date.now() - exhaustedToastCooldownRef.current > 8000) {
        exhaustedToastCooldownRef.current = Date.now();
        showToast('Thể lực đã cạn — nhấn Ngủ / Nghỉ để hồi phục nhanh!');
      }
    },
    onContextUpdate: (action) => {
      setSmartContext(action);
    },
    onSlalomBuoyPassed: (_buoyIndex, completedCount, finished) => {
      setSlalomState((prev) =>
        prev
          ? {
              ...prev,
              passed: completedCount,
              active: !finished,
              elapsedSec: (Date.now() - prev.startAt) / 1000,
            }
          : null,
      );
      if (finished) {
        engineRef.current?.setSlalomActive(false);
        engineRef.current?.playChapterUnlock();
        setHarmonyScore((s) => s + 180);
        showToast('Hoàn thành đường đua 8 phao đôi! · +180 Đồng điệu');
      } else {
        engineRef.current?.playReactionChime(1);
        showToast(`Đã vượt cổng phao ${completedCount}/${SLALOM_BUOYS.length}!`);
      }
    },
    onOrbitChange: (active) => {
      setOrbitActive(active);
    },
    onSleepChange: (sleeping) => {
      setIsSleeping(sleeping);
      if (sleeping) persistAutoSave();
    },
    onAutoSteerStop: () => {
      setAutoSteerSpot(null);
    },
    onFpsUpdate: (fps) => {
      setLiveFps(fps);
    },
    onInteractTargetChange: (target) => {
      setInteractTarget(target);
    },
    onSeatedPropChange: (kind) => {
      setSeatedProp(kind);
    },
    onReelKey: () => {
      handleReelIn();
    },
    onWorldInteract: (action, spotId) => {
      if (action === 'cook') {
        openHub('cooking');
      } else if (action === 'sleep') {
        engineRef.current?.triggerCoupleActivity('nap_together');
      } else if (action === 'tea') {
        handleTriggerActivity('tea_toast');
      } else if (action === 'music') {
        handleTriggerActivity('play_music');
      } else if (action === 'chime') {
        handleTriggerActivity('ring_chime');
      } else if (action === 'lanternSpark') {
        setActiveModal('lantern');
      } else if (action === 'fishing') {
        if (stateRef.current.fishingPhase === 'bite') {
          handleReelIn();
        } else if (stateRef.current.fishingOpen) {
          handleCloseFishing();
        } else {
          handleStartCast();
        }
      } else if (action === 'creature' && spotId) {
        setFocusedCreatureId(spotId);
        handleInteractCreature(spotId, 'pet');
      } else if (action === 'npc' && spotId) {
        handleTalkNpc(spotId);
      } else if (action === 'sit_bench') {
        engineRef.current?.enterWorldSeat('bench', spotId);
        engineRef.current?.playReactionChime(1);
        setHarmonyScore((s) => s + 15);
        setStamina((st) => Math.min(STAMINA_MAX, st + 10));
        showToast('Đang ngồi ghế gỗ ngắm hồ yên bình · [WASD] đứng dậy (+15 Hòa điệu, +10 Thể lực)');
      } else if (action === 'swing') {
        engineRef.current?.enterWorldSeat('swing', spotId);
        engineRef.current?.playReactionChime(3);
        setHarmonyScore((s) => s + 25);
        setStamina((st) => Math.min(STAMINA_MAX, st + 4));
        showToast('Đang đu xích đu ven vịnh đón gió · [WASD] đứng dậy (+25 Hòa điệu)');
      } else if (action === 'gather_item') {
        const key = spotId ?? 'default';
        if (gatheredSpotIdsRef.current.has(key)) return;
        gatheredSpotIdsRef.current.add(key);
        engineRef.current?.markCollectibleGathered(spotId);
        engineRef.current?.playReactionChime(5);
        setHarmonyScore((s) => s + 30);
        setStamina((st) => Math.min(STAMINA_MAX, st + 12));
        showToast('Đã nhặt kỷ vật ánh ngọc (+30 Hòa điệu, +12 Thể lực)');
      } else if (action === 'checkin' && spotId) {
        const spot = CHECKIN_SPOTS.find((s) => s.id === spotId);
        if (!spot) return;
        const pos = stateRef.current.boatPos;
        const dist = Math.hypot(pos.x - spot.x, pos.z - spot.z);
        if (dist <= spot.radius + 5) {
          if (stateRef.current.visitedCheckIns.includes(spot.id)) {
            showToast(`Bạn đã check-in tại ${spot.name}`);
          } else {
            handleCheckInSpot(spot.id);
          }
        } else {
          handleNavigateToSpot(spot);
        }
      }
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
        if (stateRef.current.activeModal === 'hub') {
          setActiveModal('none');
        } else {
          setHubTab('activities');
          setActiveModal('hub');
        }
      }
      if (action === 'journal') {
        if (stateRef.current.activeModal === 'hub') {
          setActiveModal('none');
        } else {
          setHubTab('journal');
          setActiveModal('hub');
        }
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
    engine.setMood(stateRef.current.moodId);
    engine.setSeason(stateRef.current.seasonId);
    engine.setAvatarCustomization(stateRef.current.avatarCustom);
    engine.setStamina(stateRef.current.stamina);
    const companionId = Object.values(stateRef.current.creatureBonds).find((b) => b.isCompanion)?.creatureId ?? null;
    if (companionId) engine.setCompanionCreature(companionId);
    stateRef.current.visitedCheckIns.forEach((id) => engine.markCheckInVisited(id));
    stateRef.current.completedGates.forEach((gid) => engine.markGateCompleted(gid));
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
            victoryShownRef.current = true;
            window.setTimeout(() => setPhase('gameover'), 500);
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
          mobileMode={mobileMode}
          fishingActive={fishingOpen}
          fishingPhase={fishingPhase}
          isSleeping={isSleeping}
          chatOpen={chatOpen}
          unreadChat={unreadChat}
          orbitActive={orbitActive}
          visitedCheckIns={visitedCheckIns}
          nearbyCheckIn={nearbyCheckIn}
          autoSteerSpotName={autoSteerSpot?.name ?? null}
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
          onToggleMobileMode={handleToggleMobileMode}
          onPause={() => setPhase('paused')}
          onToggleDock={() => setDockOpen((d) => !d)}
          onToggleChat={handleToggleChat}
          onCheckIn={handleCheckInSpot}
          onCancelAutoSteer={handleCancelAutoSteer}
          onResetOrbit={handleResetOrbit}
          onOpenHub={openHub}
          onOpenLantern={() => setActiveModal('lantern')}
          onOpenFishing={() => {
            if (fishingOpen) handleCloseFishing();
            else setFishingOpen(true);
          }}
          onReel={handleReelIn}
          onToggleSleep={handleToggleSleep}
          onOpenRoom={() => {
            setRoomError(null);
            setActiveModal('room');
          }}
          onCycleCamera={handleCycleCamera}
          onTakePhoto={() => handleTriggerActivity('polaroid')}
          onSendReaction={handleSendReaction}
          onTouchInput={handleTouchInput}
          stamina={stamina}
          traversalMode={traversalMode}
          smartContext={smartContext}
          seasonId={seasonId}
          joystickSettings={joystickSettings}
          activeTripTitle={ROMANTIC_TRIPS.find((t) => t.id === activeTripId)?.title ?? null}
          slalomProgress={slalomState}
          onSmartContextAction={handleSmartContextAction}
          onTraversalAction={handleTraversalAction}
          onCycleSeason={handleCycleSeason}
          interactTarget={interactTarget}
          seatedProp={seatedProp}
          onTriggerInteractTarget={() => engineRef.current?.triggerCurrentInteractTarget()}
        />
      )}

      {/* Non-blocking left-side story chapter message card */}
      {phase === 'playing' && activeChapter && activeModal === 'none' && (
        <ChapterMessageCard
          chapter={activeChapter}
          selectedChoice={storyChoices[activeChapter.id]}
          onChoose={(idx) => handleSelectStoryChoice(activeChapter.id, idx)}
          onClose={closeChapterCard}
        />
      )}

      {/* Non-blocking left-side living NPC dialogue card */}
      {phase === 'playing' && activeNpcCard && !activeChapter && activeModal === 'none' && (
        <NpcDialogueCard
          npcId={activeNpcCard.npcId}
          npcState={npcStates[activeNpcCard.npcId] ?? createInitialNpcStates()[activeNpcCard.npcId]}
          lastReply={activeNpcCard.reply}
          onTalk={handleTalkNpc}
          onGift={handleGiftNpc}
          onCoop={handleCoopNpc}
          onInvite={handleInviteNpc}
          onRespondRomance={handleRespondNpcRomance}
          onClose={() => setActiveNpcCard(null)}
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

      {activeModal === 'hub' && (
        <UnifiedHubBox
          activeTab={hubTab}
          onChangeTab={setHubTab}
          boatPos={boatPos}
          regionName={currentRegion.name}
          completedGates={completedGates}
          visitedCheckIns={visitedCheckIns}
          storyChoices={storyChoices}
          isSleeping={isSleeping}
          fishingPhase={fishingPhase}
          lastCatch={lastCatch}
          catches={fishCatches}
          roomCode={roomCode}
          seasonId={seasonId}
          traversalMode={traversalMode}
          avatarCustom={avatarCustom}
          joystickSettings={joystickSettings}
          creatureBonds={creatureBonds}
          npcStates={npcStates}
          activeTripId={activeTripId}
          slalomActive={Boolean(slalomState?.active)}
          duoFishingActive={duoFishingActive}
          focusedCreatureId={focusedCreatureId}
          focusedNpcId={activeNpcCard?.npcId ?? null}
          onTriggerActivity={handleTriggerActivity}
          onCook={handleCookMeal}
          onCast={handleStartCast}
          onReel={handleReelIn}
          onCloseFishing={handleCloseFishing}
          onReleaseFish={handleReleaseFish}
          onCheckIn={handleCheckInSpot}
          onNavigateToSpot={handleNavigateToSpot}
          onSelectChapter={(chapterId) => {
            setActiveChapterId(chapterId);
            setActiveModal('none');
          }}
          onOpenLantern={() => setActiveModal('lantern')}
          onOpenTelepathy={openTelepathy}
          onOpenRoom={() => {
            setRoomError(null);
            setActiveModal('room');
          }}
          onSelectSeason={handleSelectSeason}
          onSelectTrip={handleSelectTrip}
          onTraversalAction={handleTraversalAction}
          onMicroExpression={handleMicroExpression}
          onInteractCreature={handleInteractCreature}
          onToggleCompanion={handleToggleCompanion}
          onTalkNpc={handleTalkNpc}
          onGiftNpc={handleGiftNpc}
          onCoopNpc={handleCoopNpc}
          onInviteNpc={handleInviteNpc}
          onRespondNpcRomance={handleRespondNpcRomance}
          onChangeAvatar={handleChangeAvatar}
          onChangeJoystick={setJoystickSettings}
          onResetJoystick={() => setJoystickSettings(DEFAULT_JOYSTICK_SETTINGS)}
          onStartMinigame={handleStartMinigame}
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
          mobileMode={mobileMode}
          onToggleMobileMode={handleToggleMobileMode}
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
