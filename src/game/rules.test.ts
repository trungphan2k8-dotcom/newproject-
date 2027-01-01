import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHECKIN_SPOTS,
  COUPLE_ACTIVITIES,
  FISH_SPECIES,
  FPS_OPTIONS,
  LANTERN_GATES,
  QUICK_CHAT_PHRASES,
  STORY_CHAPTERS,
  TELEPATHY_QUESTIONS,
  WORLD_RADIUS,
  calculateStrokeScore,
  clampTargetFps,
  evaluateTelepathyAnswers,
  findNearbyCheckIn,
  findNearestUncompletedGate,
  findReachedGate,
  findRegionForPosition,
  generateRoomCode,
  isSyncStroke,
  isValidRoomCode,
  nextMood,
  nextTargetFps,
  normalizeRoomCode,
  resolveBoatStep,
  rollCatchFish,
  sanitizeChatMessage,
  sanitizeDisplayName,
  sanitizeWishMessage,
} from './rules';

test('room code normalization and validation', () => {
  assert.equal(normalizeRoomCode('ab-9c2'), 'AB9C');
  assert.equal(isValidRoomCode('AB9C'), true);
  assert.equal(isValidRoomCode('A9'), false);
  const generated = generateRoomCode(() => 0.12);
  assert.equal(isValidRoomCode(generated), true);
});

test('name and wish sanitization trim whitespace and enforce limits', () => {
  assert.equal(sanitizeDisplayName('   Minh   Anh  ', 'Bạn'), 'Minh Anh');
  assert.equal(sanitizeDisplayName('   ', 'Người thương'), 'Người thương');
  assert.equal(sanitizeWishMessage('  Mãi   bên nhau nhé  '), 'Mãi bên nhau nhé');
  assert.equal(sanitizeWishMessage('a'.repeat(120)).length, 80);
});

test('mood cycles through sunset -> twilight -> night -> sunset', () => {
  assert.equal(nextMood('sunset'), 'twilight');
  assert.equal(nextMood('twilight'), 'night');
  assert.equal(nextMood('night'), 'sunset');
});

test('sync oar bonus triggers inside window and increments streak', () => {
  assert.equal(isSyncStroke(1000, 1800, 1400), true);
  assert.equal(isSyncStroke(1000, 3200, 1400), false);
  const synced = calculateStrokeScore(2, true);
  assert.equal(synced.nextStreak, 3);
  assert.equal(synced.pointsAdded, 40);
  const solo = calculateStrokeScore(1, false);
  assert.equal(solo.pointsAdded, 10);
});

test('telepathy evaluation reveals only when all players answered', () => {
  assert.deepEqual(
    evaluateTelepathyAnswers(['p1', 'p2'], { p1: 0 }),
    { revealed: false, matched: false, bonusPoints: 0 },
  );
  assert.deepEqual(
    evaluateTelepathyAnswers(['p1', 'p2'], { p1: 1, p2: 1 }),
    { revealed: true, matched: true, bonusPoints: 120 },
  );
  assert.deepEqual(
    evaluateTelepathyAnswers(['p1', 'p2'], { p1: 0, p2: 1 }),
    { revealed: true, matched: false, bonusPoints: 50 },
  );
  assert.deepEqual(
    evaluateTelepathyAnswers(['p1'], { p1: 0 }),
    { revealed: true, matched: true, bonusPoints: 40 },
  );
});

test('boat physics advances forward, respects bridge clearance, and clamps world radius', () => {
  const start = { x: 0, z: 10, heading: 0, speed: 0, angularVel: 0 };
  const moved = resolveBoatStep(start, { forward: 1, turn: 0 }, 0.05);
  assert.ok(moved.z < start.z, 'boat should move toward -Z when heading is 0');
  assert.ok(moved.speed > 0);

  // Under the center of the Stone Arch Bridge (-24, 0) must remain unobstructed
  const underBridge = resolveBoatStep({ x: 0, z: -24, heading: 0, speed: 4, angularVel: 0 }, { forward: 1, turn: 0 }, 0.05);
  assert.equal(underBridge.x, 0);
  assert.ok(underBridge.z < -24);

  // World boundary clamp
  const outside = resolveBoatStep({ x: WORLD_RADIUS + 20, z: 0, heading: 0, speed: 5, angularVel: 0 }, { forward: 0, turn: 0 }, 0.05);
  assert.ok(Math.hypot(outside.x, outside.z) < WORLD_RADIUS);
});

test('findReachedGate skips completed gates and detects uncompleted ones', () => {
  const hitStart = findReachedGate(0, 4, []);
  assert.equal(hitStart?.id, 'gate-start');
  const skipped = findReachedGate(0, 4, ['gate-start']);
  assert.equal(skipped, null);
  const hitBridge = findReachedGate(0.5, -24.5, ['gate-start']);
  assert.equal(hitBridge?.id, 'gate-bridge');
});

test('expanded archipelago, 10-chapter story, region lookup, and nearest gate beacon', () => {
  assert.equal(WORLD_RADIUS, 220);
  assert.equal(LANTERN_GATES.length, 10);
  assert.equal(STORY_CHAPTERS.length, 10);
  assert.equal(TELEPATHY_QUESTIONS.length, 10);

  // Every gate maps to a story chapter
  for (const gate of LANTERN_GATES) {
    assert.ok(
      STORY_CHAPTERS.some((ch) => ch.gateId === gate.id),
      `Missing story chapter for gate ${gate.id}`,
    );
  }

  assert.equal(findRegionForPosition(0, 0).id, 'bridge');
  assert.equal(findRegionForPosition(-90, -40).id, 'sakura');
  assert.equal(findRegionForPosition(0, -130).id, 'shrine');
  assert.equal(findRegionForPosition(120, 20).id, 'lighthouse');
  assert.equal(findRegionForPosition(-15, 130).id, 'moon');

  const nearest = findNearestUncompletedGate(0, 14, []);
  assert.equal(nearest?.gate.id, 'gate-start');
  assert.ok((nearest?.distance ?? 0) > 9 && (nearest?.distance ?? 0) < 11);

  const afterStart = findNearestUncompletedGate(0, 14, ['gate-start']);
  assert.notEqual(afterStart?.gate.id, 'gate-start');

  const noneLeft = findNearestUncompletedGate(0, 14, LANTERN_GATES.map((g) => g.id));
  assert.equal(noneLeft, null);
});

test('fishing species, couple activities, and FPS target helpers', () => {
  assert.equal(FISH_SPECIES.length, 14);
  assert.equal(COUPLE_ACTIVITIES.length, 5);
  assert.deepEqual(FPS_OPTIONS, [45, 60, 120]);

  assert.equal(clampTargetFps(45), 45);
  assert.equal(clampTargetFps('120'), 120);
  assert.equal(clampTargetFps(99), 60);
  assert.equal(clampTargetFps(null), 60);

  assert.equal(nextTargetFps(45), 60);
  assert.equal(nextTargetFps(60), 120);
  assert.equal(nextTargetFps(120), 45);

  const commonCatch = rollCatchFish('bridge', () => 0.1);
  assert.equal(commonCatch.species.rarity, 'common');
  assert.ok(commonCatch.weightKg >= commonCatch.species.minKg && commonCatch.weightKg <= commonCatch.species.maxKg);

  const epicCatch = rollCatchFish('shrine', () => 0.8);
  assert.equal(epicCatch.species.rarity, 'epic');

  const legendaryCatch = rollCatchFish('shrine', () => 0.95);
  assert.equal(legendaryCatch.species.rarity, 'legendary');
  assert.equal(legendaryCatch.species.id, 'fish-golden-dragon');
});

test('10 scenic check-in spots and chat sanitization helpers', () => {
  assert.equal(CHECKIN_SPOTS.length, 10);
  assert.equal(QUICK_CHAT_PHRASES.length, 6);

  assert.equal(sanitizeChatMessage('  Thương   bạn nhiều lắm  '), 'Thương bạn nhiều lắm');
  assert.equal(sanitizeChatMessage('x'.repeat(220)).length, 160);

  const willow = CHECKIN_SPOTS.find((s) => s.id === 'ci-willow-arch')!;
  const found = findNearbyCheckIn(willow.x + 2, willow.z - 2);
  assert.equal(found?.spot.id, 'ci-willow-arch');
  assert.equal(findNearbyCheckIn(0, 14), null);
});
