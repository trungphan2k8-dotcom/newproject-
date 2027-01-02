export type TimeMoodId = 'sunset' | 'twilight' | 'night';

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

export type TraversalMode = 'boat' | 'land' | 'swim' | 'dive';

export type RomanticTripId = 'sunset_cove' | 'bioluminescent_sea';

export type MinigameId = 'slalom' | 'duo_fishing';

export type ReactionKind = 'heart' | 'spark' | 'wave' | 'kiss';

export type CoupleActivityKind =
  | 'hold_hands'
  | 'tea_toast'
  | 'cook_meal'
  | 'nap_together'
  | 'polaroid'
  | 'stargaze'
  | 'slow_dance'
  | 'play_music'
  | 'scatter_petals'
  | 'light_fireworks'
  | 'ring_chime'
  | 'feed_fish';

export type TargetFps = 45 | 60 | 120;

export type CoupleRole = 'host' | 'partner' | 'solo';

export type AvatarHairStyle = 'bob' | 'long' | 'bun' | 'short_curl' | 'twin_tails';
export type AvatarOutfitStyle = 'sailor' | 'kimono' | 'cardigan' | 'sundress' | 'explorer';
export type AvatarAccessory = 'none' | 'flower_crown' | 'beret' | 'ribbon' | 'scarf' | 'star_pin';

export interface AvatarCustomization {
  hairStyle: AvatarHairStyle;
  hairColor: string;
  outfitStyle: AvatarOutfitStyle;
  outfitColor: string;
  accessory: AvatarAccessory;
  skinTone: string;
}

export interface JoystickSettings {
  sizePx: number;
  opacity: number;
  deadzone: number;
}

export type CreatureHabitat = 'land' | 'water' | 'sky';

export interface CreatureBondState {
  creatureId: string;
  affinity: number;
  fedCount: number;
  petCount: number;
  unlockedAnim: boolean;
  isCompanion: boolean;
  lastGiftAt: number;
}

export interface NpcState {
  npcId: string;
  affinity: number;
  talkedCount: number;
  invited: boolean;
  coopCompleted: boolean;
  goalProgress: number;
  memories: string[];
  pendingPrompt: 'hug' | 'kiss' | null;
}

export type SmartContextKind =
  | 'board_boat'
  | 'disembark'
  | 'swim'
  | 'dive'
  | 'surface'
  | 'checkin'
  | 'pet_creature'
  | 'talk_npc'
  | 'sleep';

export interface SmartContextAction {
  kind: SmartContextKind;
  label: string;
  targetId?: string;
  targetName?: string;
}

export interface AutoSavePayload {
  version: number;
  playerName: string;
  harmonyScore: number;
  stamina: number;
  visitedCheckIns: string[];
  completedGates: string[];
  storyChoices: Record<string, number>;
  fishCatches: FishCatchRecord[];
  lanternsCount: number;
  moodId: TimeMoodId;
  seasonId: SeasonId;
  creatureBonds: Record<string, CreatureBondState>;
  npcStates: Record<string, NpcState>;
  avatarCustom: AvatarCustomization;
  joystickSettings: JoystickSettings;
  savedAt: number;
}

export interface PlayerIdentity {
  id: string;
  name: string;
  role: 'host' | 'partner';
  color: string;
  connected: boolean;
}

export interface WishLanternData {
  id: string;
  authorName: string;
  message: string;
  x: number;
  z: number;
  y: number;
  hue: number;
  createdAt: number;
}

export type FishRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface FishCatchRecord {
  id: string;
  speciesId: string;
  speciesName: string;
  rarity: FishRarity;
  weightKg: number;
  quote: string;
  colorHex?: string;
  caughtBy: string;
  regionName: string;
  points: number;
  caughtAt: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  role: 'host' | 'partner' | 'solo';
  text: string;
  createdAt: number;
}

export interface BoatSyncState {
  x: number;
  z: number;
  heading: number;
  speed: number;
  angularVel: number;
  leftOarPhase: number;
  rightOarPhase: number;
  lastLeftStrokeAt: number;
  lastRightStrokeAt: number;
  updatedAt: number;
}

export interface TelepathySession {
  id: string;
  questionId: string;
  answers: Record<string, number>; // playerId -> choice index (0 or 1)
  revealed: boolean;
  matched: boolean;
}

export interface RoomSnapshot {
  code: string;
  mood: TimeMoodId;
  players: PlayerIdentity[];
  boat: BoatSyncState;
  harmonyScore: number;
  syncStreak: number;
  completedGates: string[];
  visitedCheckIns: string[];
  storyChoices: Record<string, number>;
  lanterns: WishLanternData[];
  fishCatches: FishCatchRecord[];
  chatMessages: ChatMessage[];
  telepathy: TelepathySession | null;
  startedAt: number;
}

export type ClientToServerMessage =
  | { type: 'room:create'; name: string }
  | { type: 'room:join'; code: string; name: string }
  | { type: 'room:leave' }
  | { type: 'oar:stroke'; side: 'left' | 'right'; power: number; turnDir: number }
  | { type: 'boat:sync'; x: number; z: number; heading: number; speed: number; angularVel: number; leftOarPhase: number; rightOarPhase: number }
  | { type: 'gate:collect'; gateId: string }
  | { type: 'checkin:visit'; spotId: string }
  | { type: 'story:choose'; chapterId: string; choiceIndex: number }
  | { type: 'lantern:release'; id: string; message: string; x: number; z: number; hue: number }
  | { type: 'fish:catch'; record: FishCatchRecord }
  | { type: 'fish:release'; fishId: string }
  | { type: 'chat:send'; id: string; text: string }
  | { type: 'activity:trigger'; id: string; activity: CoupleActivityKind }
  | { type: 'telepathy:start'; questionId: string }
  | { type: 'telepathy:answer'; sessionId: string; choiceIndex: number }
  | { type: 'reaction:send'; id: string; kind: ReactionKind }
  | { type: 'mood:set'; mood: TimeMoodId }
  | { type: 'session:reset' };

export type ServerToClientMessage =
  | { type: 'room:joined'; selfId: string; role: 'host' | 'partner'; room: RoomSnapshot }
  | { type: 'room:error'; message: string }
  | { type: 'room:updated'; room: RoomSnapshot }
  | { type: 'player:joined'; player: PlayerIdentity; players: PlayerIdentity[] }
  | { type: 'player:left'; playerId: string; players: PlayerIdentity[] }
  | { type: 'oar:pulse'; playerId: string; side: 'left' | 'right'; syncBonus: boolean; streak: number; harmonyScore: number; power: number; turnDir: number }
  | { type: 'boat:state'; boat: BoatSyncState; fromId: string }
  | { type: 'gate:collected'; gateId: string; harmonyScore: number; syncStreak: number; completedGates: string[] }
  | { type: 'checkin:updated'; spotId: string; visitedCheckIns: string[]; harmonyScore: number; byName: string }
  | { type: 'story:updated'; chapterId: string; choiceIndex: number; harmonyScore: number; storyChoices: Record<string, number> }
  | { type: 'lantern:released'; lantern: WishLanternData; harmonyScore: number }
  | { type: 'fish:caught'; record: FishCatchRecord; harmonyScore: number }
  | { type: 'fish:released'; fishId: string; harmonyScore: number; fishCatches: FishCatchRecord[] }
  | { type: 'chat:message'; message: ChatMessage }
  | { type: 'activity:received'; id: string; fromId: string; fromName: string; activity: CoupleActivityKind; harmonyScore: number }
  | { type: 'telepathy:updated'; telepathy: TelepathySession; harmonyScore: number }
  | { type: 'reaction:received'; id: string; fromId: string; fromName: string; kind: ReactionKind }
  | { type: 'mood:changed'; mood: TimeMoodId };
