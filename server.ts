import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { randomUUID } from 'crypto';
import type {
  BoatSyncState,
  ChatMessage,
  ClientToServerMessage,
  CoupleActivityKind,
  FishCatchRecord,
  PlayerIdentity,
  RoomSnapshot,
  ServerToClientMessage,
  TelepathySession,
  TimeMoodId,
  WishLanternData,
} from './src/game/protocol.ts';
import {
  CHECKIN_SPOTS,
  MOOD_PRESETS,
  TELEPATHY_QUESTIONS,
  calculateStrokeScore,
  evaluateTelepathyAnswers,
  generateRoomCode,
  isSyncStroke,
  isValidRoomCode,
  normalizeRoomCode,
  sanitizeChatMessage,
  sanitizeDisplayName,
  sanitizeWishMessage,
} from './src/game/rules.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface ConnectedClient {
  id: string;
  ws: WebSocket;
  roomCode: string | null;
  role: 'host' | 'partner';
  name: string;
}

interface RoomState {
  code: string;
  mood: TimeMoodId;
  players: Map<string, PlayerIdentity>;
  sockets: Map<string, ConnectedClient>;
  boat: BoatSyncState;
  harmonyScore: number;
  syncStreak: number;
  completedGates: Set<string>;
  visitedCheckIns: Set<string>;
  storyChoices: Map<string, number>;
  lanterns: WishLanternData[];
  lanternIds: Set<string>;
  fishCatches: FishCatchRecord[];
  fishIds: Set<string>;
  chatMessages: ChatMessage[];
  chatIds: Set<string>;
  activityIds: Set<string>;
  reactionIds: Set<string>;
  telepathy: TelepathySession | null;
  startedAt: number;
  lastActiveAt: number;
}

const rooms = new Map<string, RoomState>();

function createInitialBoat(): BoatSyncState {
  return {
    x: 0,
    z: 14,
    heading: 0,
    speed: 0,
    angularVel: 0,
    leftOarPhase: 0,
    rightOarPhase: 0,
    lastLeftStrokeAt: 0,
    lastRightStrokeAt: 0,
    updatedAt: Date.now(),
  };
}

function serializeRoom(room: RoomState): RoomSnapshot {
  return {
    code: room.code,
    mood: room.mood,
    players: Array.from(room.players.values()),
    boat: { ...room.boat },
    harmonyScore: room.harmonyScore,
    syncStreak: room.syncStreak,
    completedGates: Array.from(room.completedGates),
    visitedCheckIns: Array.from(room.visitedCheckIns),
    storyChoices: Object.fromEntries(room.storyChoices.entries()),
    lanterns: room.lanterns.slice(-40),
    fishCatches: room.fishCatches.slice(-50),
    chatMessages: room.chatMessages.slice(-60),
    telepathy: room.telepathy ? { ...room.telepathy, answers: { ...room.telepathy.answers } } : null,
    startedAt: room.startedAt,
  };
}

function sendJson(ws: WebSocket, message: ServerToClientMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcast(room: RoomState, message: ServerToClientMessage, excludeId?: string): void {
  const payload = JSON.stringify(message);
  for (const [id, client] of room.sockets.entries()) {
    if (excludeId && id === excludeId) continue;
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(payload);
    }
  }
}

function leaveCurrentRoom(client: ConnectedClient): void {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  const previousCode = client.roomCode;
  client.roomCode = null;
  if (!room) return;

  room.sockets.delete(client.id);
  room.players.delete(client.id);
  room.lastActiveAt = Date.now();

  if (room.sockets.size === 0) {
    rooms.delete(previousCode);
    return;
  }

  // Promote remaining connected player to host if host left
  const remaining = Array.from(room.players.values());
  if (!remaining.some((p) => p.role === 'host') && remaining[0]) {
    remaining[0].role = 'host';
    remaining[0].color = '#e9c47b';
    const remainingSock = room.sockets.get(remaining[0].id);
    if (remainingSock) remainingSock.role = 'host';
  }

  broadcast(room, {
    type: 'player:left',
    playerId: client.id,
    players: Array.from(room.players.values()),
  });
}

function allocateRoomCode(): string {
  for (let i = 0; i < 40; i++) {
    const candidate = generateRoomCode();
    if (!rooms.has(candidate)) return candidate;
  }
  return randomUUID().slice(0, 4).toUpperCase();
}

function handleMessage(client: ConnectedClient, raw: string): void {
  let msg: ClientToServerMessage;
  try {
    msg = JSON.parse(raw) as ClientToServerMessage;
  } catch {
    return;
  }
  if (!msg || typeof msg.type !== 'string') return;

  if (msg.type === 'room:create') {
    leaveCurrentRoom(client);
    const code = allocateRoomCode();
    const playerName = sanitizeDisplayName(msg.name || '', 'Người thương 1');
    const player: PlayerIdentity = {
      id: client.id,
      name: playerName,
      role: 'host',
      color: '#e9c47b',
      connected: true,
    };
    const room: RoomState = {
      code,
      mood: 'sunset',
      players: new Map([[client.id, player]]),
      sockets: new Map([[client.id, client]]),
      boat: createInitialBoat(),
      harmonyScore: 0,
      syncStreak: 0,
      completedGates: new Set(),
      visitedCheckIns: new Set(),
      storyChoices: new Map(),
      lanterns: [],
      lanternIds: new Set(),
      fishCatches: [],
      fishIds: new Set(),
      chatMessages: [],
      chatIds: new Set(),
      activityIds: new Set(),
      reactionIds: new Set(),
      telepathy: null,
      startedAt: Date.now(),
      lastActiveAt: Date.now(),
    };
    rooms.set(code, room);
    client.roomCode = code;
    client.role = 'host';
    client.name = playerName;

    sendJson(client.ws, {
      type: 'room:joined',
      selfId: client.id,
      role: 'host',
      room: serializeRoom(room),
    });
    return;
  }

  if (msg.type === 'room:join') {
    const code = normalizeRoomCode(msg.code || '');
    if (!isValidRoomCode(code)) {
      sendJson(client.ws, { type: 'room:error', message: 'Mã phòng cần đúng 4 ký tự.' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      sendJson(client.ws, { type: 'room:error', message: 'Không tìm thấy phòng này. Kiểm tra lại mã nhé.' });
      return;
    }
    if (room.players.size >= 2 && !room.players.has(client.id)) {
      sendJson(client.ws, { type: 'room:error', message: 'Phòng đôi đã đủ 2 người rồi.' });
      return;
    }

    leaveCurrentRoom(client);
    const playerName = sanitizeDisplayName(msg.name || '', 'Người thương 2');
    const role: 'host' | 'partner' = room.players.size === 0 ? 'host' : 'partner';
    const player: PlayerIdentity = {
      id: client.id,
      name: playerName,
      role,
      color: role === 'host' ? '#e9c47b' : '#e28b7c',
      connected: true,
    };

    room.players.set(client.id, player);
    room.sockets.set(client.id, client);
    room.lastActiveAt = Date.now();
    client.roomCode = code;
    client.role = role;
    client.name = playerName;

    sendJson(client.ws, {
      type: 'room:joined',
      selfId: client.id,
      role,
      room: serializeRoom(room),
    });

    broadcast(
      room,
      {
        type: 'player:joined',
        player,
        players: Array.from(room.players.values()),
      },
      client.id,
    );
    return;
  }

  if (msg.type === 'room:leave') {
    leaveCurrentRoom(client);
    return;
  }

  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  if (!room) return;
  room.lastActiveAt = Date.now();

  switch (msg.type) {
    case 'oar:stroke': {
      const now = Date.now();
      const side = msg.side === 'right' ? 'right' : 'left';
      const power = Number.isFinite(msg.power) ? Math.max(0.2, Math.min(1.5, msg.power)) : 1;
      const turnDir = Number.isFinite(msg.turnDir) ? Math.max(-1, Math.min(1, msg.turnDir)) : 0;
      const otherLast = side === 'left' ? room.boat.lastRightStrokeAt : room.boat.lastLeftStrokeAt;
      const syncBonus = room.players.size >= 2 && isSyncStroke(otherLast, now);
      if (side === 'left') room.boat.lastLeftStrokeAt = now;
      else room.boat.lastRightStrokeAt = now;

      const scoreRes = calculateStrokeScore(room.syncStreak, syncBonus);
      room.syncStreak = scoreRes.nextStreak;
      room.harmonyScore += syncBonus ? scoreRes.pointsAdded : 0;

      broadcast(room, {
        type: 'oar:pulse',
        playerId: client.id,
        side,
        syncBonus,
        streak: room.syncStreak,
        harmonyScore: room.harmonyScore,
        power,
        turnDir,
      });
      break;
    }

    case 'boat:sync': {
      if (!Number.isFinite(msg.x) || !Number.isFinite(msg.z) || !Number.isFinite(msg.heading)) return;
      room.boat.x = Math.max(-230, Math.min(230, msg.x));
      room.boat.z = Math.max(-230, Math.min(230, msg.z));
      room.boat.heading = msg.heading;
      room.boat.speed = Number.isFinite(msg.speed) ? Math.max(-10, Math.min(24, msg.speed)) : 0;
      room.boat.angularVel = Number.isFinite(msg.angularVel) ? Math.max(-4, Math.min(4, msg.angularVel)) : 0;
      room.boat.leftOarPhase = Number.isFinite(msg.leftOarPhase) ? msg.leftOarPhase : room.boat.leftOarPhase;
      room.boat.rightOarPhase = Number.isFinite(msg.rightOarPhase) ? msg.rightOarPhase : room.boat.rightOarPhase;
      room.boat.updatedAt = Date.now();

      broadcast(
        room,
        {
          type: 'boat:state',
          boat: { ...room.boat },
          fromId: client.id,
        },
        client.id,
      );
      break;
    }

    case 'gate:collect': {
      if (typeof msg.gateId !== 'string' || room.completedGates.has(msg.gateId)) return;
      room.completedGates.add(msg.gateId);
      room.syncStreak = Math.min(room.syncStreak + 1, 25);
      room.harmonyScore += 100 + room.syncStreak * 10;
      broadcast(room, {
        type: 'gate:collected',
        gateId: msg.gateId,
        harmonyScore: room.harmonyScore,
        syncStreak: room.syncStreak,
        completedGates: Array.from(room.completedGates),
      });
      break;
    }

    case 'story:choose': {
      if (typeof msg.chapterId !== 'string') return;
      const choiceIndex = msg.choiceIndex === 1 ? 1 : 0;
      const isNew = !room.storyChoices.has(msg.chapterId);
      room.storyChoices.set(msg.chapterId, choiceIndex);
      if (isNew) {
        room.harmonyScore += 80;
      }
      broadcast(room, {
        type: 'story:updated',
        chapterId: msg.chapterId,
        choiceIndex,
        harmonyScore: room.harmonyScore,
        storyChoices: Object.fromEntries(room.storyChoices.entries()),
      });
      break;
    }

    case 'lantern:release': {
      if (typeof msg.id !== 'string' || room.lanternIds.has(msg.id)) return;
      const cleanMessage = sanitizeWishMessage(msg.message || '') || 'Mãi bình yên bên nhau';
      const lantern: WishLanternData = {
        id: msg.id.slice(0, 48),
        authorName: client.name,
        message: cleanMessage,
        x: Number.isFinite(msg.x) ? Math.max(-225, Math.min(225, msg.x)) : room.boat.x,
        z: Number.isFinite(msg.z) ? Math.max(-225, Math.min(225, msg.z)) : room.boat.z,
        y: 1.6,
        hue: Number.isFinite(msg.hue) ? msg.hue : 36,
        createdAt: Date.now(),
      };
      room.lanternIds.add(lantern.id);
      room.lanterns.push(lantern);
      if (room.lanterns.length > 60) room.lanterns.shift();
      room.harmonyScore += 60;

      broadcast(room, {
        type: 'lantern:released',
        lantern,
        harmonyScore: room.harmonyScore,
      });
      break;
    }

    case 'checkin:visit': {
      if (typeof msg.spotId !== 'string') return;
      const spot = CHECKIN_SPOTS.find((s) => s.id === msg.spotId);
      if (!spot || room.visitedCheckIns.has(spot.id)) return;
      room.visitedCheckIns.add(spot.id);
      room.harmonyScore += spot.points;
      broadcast(room, {
        type: 'checkin:updated',
        spotId: spot.id,
        visitedCheckIns: Array.from(room.visitedCheckIns),
        harmonyScore: room.harmonyScore,
        byName: client.name,
      });
      break;
    }

    case 'fish:catch': {
      const rec = msg.record;
      if (!rec || typeof rec.id !== 'string' || room.fishIds.has(rec.id)) return;
      const points = Number.isFinite(rec.points) ? Math.max(10, Math.min(300, Math.round(rec.points))) : 50;
      const validRarity = rec.rarity === 'legendary' || rec.rarity === 'epic' || rec.rarity === 'rare' ? rec.rarity : 'common';
      const cleanRecord: FishCatchRecord = {
        id: rec.id.slice(0, 48),
        speciesId: String(rec.speciesId || '').slice(0, 40),
        speciesName: String(rec.speciesName || 'Cá hồ hoàng hôn').slice(0, 48),
        rarity: validRarity,
        weightKg: Number.isFinite(rec.weightKg) ? Math.max(0.1, Math.min(20, rec.weightKg)) : 1.0,
        quote: String(rec.quote || '').slice(0, 140),
        colorHex: typeof rec.colorHex === 'string' ? rec.colorHex.slice(0, 16) : undefined,
        caughtBy: client.name,
        regionName: String(rec.regionName || 'Cầu Vòm Đá').slice(0, 40),
        points,
        caughtAt: Date.now(),
      };
      room.fishIds.add(cleanRecord.id);
      room.fishCatches.push(cleanRecord);
      if (room.fishCatches.length > 60) room.fishCatches.shift();
      room.harmonyScore += points;
      broadcast(room, {
        type: 'fish:caught',
        record: cleanRecord,
        harmonyScore: room.harmonyScore,
      });
      break;
    }

    case 'fish:release': {
      if (typeof msg.fishId !== 'string') return;
      const idx = room.fishCatches.findIndex((f) => f.id === msg.fishId);
      if (idx === -1) return;
      room.fishCatches.splice(idx, 1);
      room.harmonyScore += 25;
      broadcast(room, {
        type: 'fish:released',
        fishId: msg.fishId,
        harmonyScore: room.harmonyScore,
        fishCatches: room.fishCatches.slice(-50),
      });
      break;
    }

    case 'chat:send': {
      if (typeof msg.id !== 'string' || room.chatIds.has(msg.id)) return;
      const clean = sanitizeChatMessage(msg.text || '');
      if (!clean) return;
      room.chatIds.add(msg.id);
      if (room.chatIds.size > 160) {
        const first = room.chatIds.values().next().value;
        if (first) room.chatIds.delete(first);
      }
      const chatMessage: ChatMessage = {
        id: msg.id.slice(0, 48),
        senderId: client.id,
        senderName: client.name,
        role: client.role,
        text: clean,
        createdAt: Date.now(),
      };
      room.chatMessages.push(chatMessage);
      if (room.chatMessages.length > 80) room.chatMessages.shift();
      broadcast(room, { type: 'chat:message', message: chatMessage });
      break;
    }

    case 'activity:trigger': {
      if (typeof msg.id !== 'string' || room.activityIds.has(msg.id)) return;
      const valid = new Set<CoupleActivityKind>([
        'hold_hands',
        'tea_toast',
        'cook_meal',
        'nap_together',
        'polaroid',
        'stargaze',
        'slow_dance',
        'play_music',
        'scatter_petals',
        'light_fireworks',
        'ring_chime',
        'feed_fish',
      ]);
      if (!valid.has(msg.activity)) return;
      room.activityIds.add(msg.id);
      if (room.activityIds.size > 120) {
        const first = room.activityIds.values().next().value;
        if (first) room.activityIds.delete(first);
      }
      room.harmonyScore += 55;
      broadcast(room, {
        type: 'activity:received',
        id: msg.id,
        fromId: client.id,
        fromName: client.name,
        activity: msg.activity,
        harmonyScore: room.harmonyScore,
      });
      break;
    }

    case 'telepathy:start': {
      const exists = TELEPATHY_QUESTIONS.some((q) => q.id === msg.questionId);
      const questionId = exists ? msg.questionId : TELEPATHY_QUESTIONS[0].id;
      room.telepathy = {
        id: randomUUID(),
        questionId,
        answers: {},
        revealed: false,
        matched: false,
      };
      broadcast(room, {
        type: 'telepathy:updated',
        telepathy: { ...room.telepathy, answers: {} },
        harmonyScore: room.harmonyScore,
      });
      break;
    }

    case 'telepathy:answer': {
      if (!room.telepathy || room.telepathy.id !== msg.sessionId || room.telepathy.revealed) return;
      const choice = msg.choiceIndex === 1 ? 1 : 0;
      room.telepathy.answers[client.id] = choice;
      const evalRes = evaluateTelepathyAnswers(Array.from(room.players.keys()), room.telepathy.answers);
      room.telepathy.revealed = evalRes.revealed;
      room.telepathy.matched = evalRes.matched;
      if (evalRes.revealed) {
        room.harmonyScore += evalRes.bonusPoints;
      }
      broadcast(room, {
        type: 'telepathy:updated',
        telepathy: { ...room.telepathy, answers: { ...room.telepathy.answers } },
        harmonyScore: room.harmonyScore,
      });
      break;
    }

    case 'reaction:send': {
      if (typeof msg.id !== 'string' || room.reactionIds.has(msg.id)) return;
      const validKinds = new Set(['heart', 'spark', 'wave', 'kiss']);
      if (!validKinds.has(msg.kind)) return;
      room.reactionIds.add(msg.id);
      if (room.reactionIds.size > 120) {
        const first = room.reactionIds.values().next().value;
        if (first) room.reactionIds.delete(first);
      }
      broadcast(room, {
        type: 'reaction:received',
        id: msg.id,
        fromId: client.id,
        fromName: client.name,
        kind: msg.kind,
      });
      break;
    }

    case 'mood:set': {
      if (!(msg.mood in MOOD_PRESETS)) return;
      room.mood = msg.mood;
      broadcast(room, { type: 'mood:changed', mood: msg.mood });
      break;
    }

    case 'session:reset': {
      room.boat = createInitialBoat();
      room.harmonyScore = 0;
      room.syncStreak = 0;
      room.completedGates.clear();
      room.visitedCheckIns.clear();
      room.storyChoices.clear();
      room.fishCatches = [];
      room.fishIds.clear();
      room.chatMessages = [];
      room.chatIds.clear();
      room.telepathy = null;
      room.startedAt = Date.now();
      broadcast(room, { type: 'room:updated', room: serializeRoom(room) });
      break;
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    const client: ConnectedClient = {
      id: randomUUID(),
      ws,
      roomCode: null,
      role: 'host',
      name: 'Người thương',
    };

    ws.on('message', (data) => {
      handleMessage(client, String(data));
    });

    ws.on('close', () => {
      leaveCurrentRoom(client);
    });

    ws.on('error', () => {
      leaveCurrentRoom(client);
    });
  });

  // Periodic cleanup of stale empty rooms
  setInterval(() => {
    const cutoff = Date.now() - 1000 * 60 * 60 * 4;
    for (const [code, room] of rooms.entries()) {
      if (room.sockets.size === 0 || room.lastActiveAt < cutoff) {
        rooms.delete(code);
      }
    }
  }, 1000 * 60 * 10);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Hoàng Hôn Đôi server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
