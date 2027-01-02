import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHECKIN_SPOTS,
  COUPLE_ACTIVITIES,
  DEFAULT_AVATAR_CUSTOMIZATION,
  DEFAULT_JOYSTICK_SETTINGS,
  FISH_SPECIES,
  FPS_OPTIONS,
  GIFT_ITEMS,
  ISLAND_COLLIDERS,
  LAKE_NPCS,
  LANTERN_GATES,
  LOVE_CREATURES,
  QUICK_CHAT_PHRASES,
  ROMANTIC_TRIPS,
  SEASON_FESTIVALS,
  SLALOM_BUOYS,
  STAMINA_MAX,
  STORY_CHAPTERS,
  TELEPATHY_QUESTIONS,
  WORLD_RADIUS,
  applyJoystickDeadzone,
  calculateStrokeScore,
  clampCameraSafeY,
  clampJoystickSettings,
  clampTargetFps,
  computeSmartContextAction,
  createInitialCreatureBonds,
  createInitialNpcStates,
  evaluateBreaststrokePose,
  evaluateTelepathyAnswers,
  findNearbyCheckIn,
  findNearestUncompletedGate,
  findReachedGate,
  findRegionForPosition,
  generateRoomCode,
  giveGiftToNpc,
  interactCreature,
  isSyncStroke,
  isValidRoomCode,
  islandWalkHeightAt,
  lakebedHeightAt,
  nextMood,
  nextTargetFps,
  normalizeRoomCode,
  resolveBoatStep,
  resolveCharacterStep,
  respondToNpcRomanticPrompt,
  rollCatchFish,
  sanitizeChatMessage,
  sanitizeDisplayName,
  sanitizeWishMessage,
  stepStamina,
  talkToNpc,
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

test('fishing species, couple activities, boat recipes, and FPS target helpers', () => {
  assert.equal(FISH_SPECIES.length, 14);
  for (const sp of FISH_SPECIES) {
    assert.ok(sp.imageUrl.startsWith('/src/assets/images/fish_'), `Missing imageUrl for ${sp.id}`);
  }
  assert.equal(COUPLE_ACTIVITIES.length, 12);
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

test('50 scenic check-in spots stay clear of island colliders and within world bounds', () => {
  assert.equal(CHECKIN_SPOTS.length, 50);
  assert.equal(QUICK_CHAT_PHRASES.length, 6);

  const uniqueIds = new Set(CHECKIN_SPOTS.map((s) => s.id));
  assert.equal(uniqueIds.size, 50, 'All 50 check-in IDs must be unique');

  for (const spot of CHECKIN_SPOTS) {
    assert.ok(Math.hypot(spot.x, spot.z) < WORLD_RADIUS - 12, `${spot.id} must be well inside world boundary`);
    for (const col of ISLAND_COLLIDERS) {
      const dist = Math.hypot(spot.x - col.x, spot.z - col.z);
      assert.ok(
        dist > col.radius + 2.5,
        `${spot.id} (${spot.x}, ${spot.z}) too close (${dist.toFixed(1)}) to collider ${col.id} (r=${col.radius})`,
      );
    }
  }

  assert.equal(sanitizeChatMessage('  Thương   bạn nhiều lắm  '), 'Thương bạn nhiều lắm');
  assert.equal(sanitizeChatMessage('x'.repeat(220)).length, 160);

  const willow = CHECKIN_SPOTS.find((s) => s.id === 'ci-willow-arch')!;
  const found = findNearbyCheckIn(willow.x + 2, willow.z - 2);
  assert.equal(found?.spot.id, 'ci-willow-arch');
  assert.equal(findNearbyCheckIn(0, 14), null);
});

test('glancing boat collision slides smoothly without backward snap-back', () => {
  const pier = ISLAND_COLLIDERS[0];
  // Place boat glancing the outer edge at heading toward pier + tangent
  const start = { x: pier.x + pier.radius + 2.2, z: pier.z + 2.5, heading: 0.7, speed: 5.5, angularVel: 0 };
  let cur = start;
  for (let i = 0; i < 6; i++) {
    const next = resolveBoatStep(cur, { forward: 1, turn: 0 }, 0.03);
    assert.ok(Number.isFinite(next.x) && Number.isFinite(next.z));
    const stepMove = Math.hypot(next.x - cur.x, next.z - cur.z);
    assert.ok(stepMove < 0.8, `Should never snap backward/far on single step: moved ${stepMove}`);
    cur = next;
  }
});

test('joystick deadzone & settings clamping', () => {
  const inside = applyJoystickDeadzone(0.08, 0.08, 0.14);
  assert.equal(inside.x, 0);
  assert.equal(inside.y, 0);
  assert.equal(inside.magnitude, 0);

  const outside = applyJoystickDeadzone(0.8, 0.0, 0.14);
  assert.ok(outside.x > 0.5);
  assert.equal(outside.y, 0);

  const clamped = clampJoystickSettings({ sizePx: 300, opacity: 0.1, deadzone: 0.9 });
  assert.equal(clamped.sizePx, 168);
  assert.equal(clamped.opacity, 0.35);
  assert.equal(clamped.deadzone, 0.32);
  assert.equal(DEFAULT_JOYSTICK_SETTINGS.deadzone, 0.14);
});

test('stamina drains during sprint/dive and recovers rapidly when sleeping', () => {
  let stamina = 60;
  const sprinted = stepStamina(stamina, { isSleeping: false, isSprinting: true, mode: 'land', isMoving: true, dt: 0.1 });
  assert.ok(sprinted.stamina < stamina);

  const rested = stepStamina(sprinted.stamina, { isSleeping: true, isSprinting: false, mode: 'boat', isMoving: false, dt: 0.1 });
  assert.ok(rested.stamina > sprinted.stamina);
  assert.ok(rested.stamina <= STAMINA_MAX);
});

test('character traversal transitions land <-> swim <-> dive safely without fall-through', () => {
  const spot = CHECKIN_SPOTS[0];
  const onDock = resolveCharacterStep(
    { x: spot.x, y: islandWalkHeightAt(spot.x, spot.z), z: spot.z, heading: 0, mode: 'land', speed: 0 },
    { moveX: 0, moveZ: 0 },
    0.04,
  );
  assert.equal(onDock.mode, 'land');
  assert.ok(onDock.y > 0.2);

  // In deep bay water, pressing dive descends and clamps safely above lakebed
  let diver = { x: 0, y: -0.08, z: 30, heading: 0, mode: 'swim' as const, speed: 0 };
  let stepped = resolveCharacterStep(diver, { moveX: 0, moveZ: 0, dive: true }, 0.04);
  assert.equal(stepped.mode, 'dive');

  for (let i = 0; i < 60; i++) {
    stepped = resolveCharacterStep(stepped, { moveX: 0, moveZ: 0, dive: true }, 0.05);
  }
  const bed = lakebedHeightAt(stepped.x, stepped.z);
  assert.ok(stepped.y >= bed + 0.41, 'Diver must never fall below lakebed floor');

  // Swimming toward shallow shelf should auto-transition into wading land mode
  let shallowFound = false;
  for (let d = 1; d <= 16; d += 0.4) {
    const sx = spot.x + d;
    const sz = spot.z;
    const fy = islandWalkHeightAt(sx, sz);
    if (fy >= -0.45 && fy < 0.06) {
      const waded = resolveCharacterStep(
        { x: sx, y: -0.26, z: sz, heading: 0, mode: 'swim', speed: 0 },
        { moveX: 0, moveZ: 0 },
        0.04,
      );
      assert.equal(waded.mode, 'land');
      assert.equal(waded.wading, true);
      shallowFound = true;
      break;
    }
  }
  assert.ok(shallowFound, 'Should locate a shallow-water shelf around check-in islet for wading check');

  // Camera clamp guarantees camera stays above seabed and island floor
  const safeCamY = clampCameraSafeY(spot.x, spot.z, -5);
  assert.ok(safeCamY > islandWalkHeightAt(spot.x, spot.z));
});

test('80 love creatures (27 land, 27 water, 26 sky) support petting, favorite/dislike gifts & special anim unlock', () => {
  assert.equal(LOVE_CREATURES.length, 80);
  assert.equal(LOVE_CREATURES.filter((c) => c.habitat === 'land').length, 27);
  assert.equal(LOVE_CREATURES.filter((c) => c.habitat === 'water').length, 27);
  assert.equal(LOVE_CREATURES.filter((c) => c.habitat === 'sky').length, 26);
  assert.ok(GIFT_ITEMS.length >= 6);

  const bonds = createInitialCreatureBonds();
  const deer = LOVE_CREATURES[0];
  let bond = bonds[deer.id];

  const disliked = interactCreature(bond, deer, 'feed', deer.dislikedGiftId);
  assert.equal(disliked.affinityDelta, 0);
  assert.equal(disliked.reactionKind, 'dislike');

  const loved = interactCreature(disliked.nextBond, deer, 'feed', deer.favoriteGiftId);
  assert.equal(loved.affinityDelta, 25);
  assert.equal(loved.reactionKind, 'love');

  const petted = interactCreature(loved.nextBond, deer, 'pet');
  assert.equal(petted.nextBond.unlockedAnim, true);
  assert.ok(petted.nextBond.affinity >= 40);
});

test('5 living NPCs remember player actions and NEVER deduct points when romantic prompt is declined', () => {
  assert.equal(LAKE_NPCS.length, 5);
  const npc = LAKE_NPCS[0];
  const initial = createInitialNpcStates()[npc.id];

  const chatted = talkToNpc(initial, npc, {
    moodId: 'night',
    seasonId: 'winter',
    stamina: 25,
    fishCount: 6,
    visitedCount: 12,
  });
  assert.ok(chatted.nextState.memories.length >= 1);
  assert.ok(chatted.nextState.affinity > initial.affinity);

  const gifted = giveGiftToNpc(chatted.nextState, npc, npc.favoriteGiftId);
  assert.equal(gifted.affinityDelta, 22);

  // Trigger a romantic prompt at affinity >= 35
  const readyForPrompt = { ...gifted.nextState, pendingPrompt: 'hug' as const };
  const declined = respondToNpcRomanticPrompt(readyForPrompt, npc, false);
  assert.equal(declined.affinityDelta, 0);
  assert.equal(declined.harmonyBonus, 0);
  assert.equal(declined.nextState.affinity, readyForPrompt.affinity, 'Declining MUST NOT lower NPC affinity');
  assert.equal(declined.nextState.pendingPrompt, null);

  const accepted = respondToNpcRomanticPrompt(readyForPrompt, npc, true);
  assert.ok(accepted.affinityDelta > 0);
  assert.ok(accepted.harmonyBonus > 0);
});

test('seasons, romantic cruises, slalom buoys, avatar defaults, and smart context action resolver', () => {
  assert.equal(SEASON_FESTIVALS.length, 4);
  assert.equal(ROMANTIC_TRIPS.length, 2);
  assert.ok(ROMANTIC_TRIPS.some((t) => t.id === 'bioluminescent_sea' && t.bioluminescence > 0.5));
  assert.equal(SLALOM_BUOYS.length, 8);
  assert.ok(DEFAULT_AVATAR_CUSTOMIZATION.hairStyle);

  // Smart context resolves NPC when standing right next to NPC
  const npc = LAKE_NPCS[0];
  const ctxNpc = computeSmartContextAction({
    mode: 'land',
    playerX: npc.x + 1,
    playerY: 0.4,
    playerZ: npc.z + 1,
    boatX: 0,
    boatZ: 14,
    visitedCheckIns: [],
  });
  assert.equal(ctxNpc.kind, 'talk_npc');

  // Smart context resolves board_boat when swimming right next to boat
  const ctxBoard = computeSmartContextAction({
    mode: 'swim',
    playerX: 1,
    playerY: -0.08,
    playerZ: 15,
    boatX: 0,
    boatZ: 14,
    visitedCheckIns: [],
  });
  assert.equal(ctxBoard.kind, 'board_boat');
});

test('breaststroke pose keeps outward forward-hemisphere arms, chest-high pitch, and backward frog-kick knees', () => {
  const tread = evaluateBreaststrokePose('tread', 0.4, 0);
  assert.ok(Math.abs(tread.bodyPitchX) < 0.25, 'Treading stays nearly upright');
  assert.ok(tread.leftArmY > 0 && tread.rightArmY === -tread.leftArmY);
  assert.ok(tread.leftKneeX <= 0 && tread.rightKneeX <= 0);

  let maxOut = 0;
  let minKnee = 0;
  for (let i = 0; i < 40; i++) {
    const t = i * 0.08;
    const pose = evaluateBreaststrokePose('swim', t, 4.3);
    assert.ok(pose.bodyPitchX >= -0.88 && pose.bodyPitchX <= -0.72, 'Swim stays buoyant forward-tilted at collarbone');
    assert.ok(pose.headPitchX >= 0.68 && pose.headPitchX <= 0.84, 'Head lift stays level looking forward above water');
    assert.ok(pose.leftArmY >= 0 && pose.leftArmY <= 1.25, 'Left arm sweeps outward in forward hemisphere only');
    assert.equal(pose.rightArmY, -pose.leftArmY, 'Breaststroke arms stay symmetric');
    assert.ok(pose.leftArmX >= 0.84 && pose.leftArmX <= 1.54, 'Arms sweep cleanly through waterline ahead of chest');
    assert.ok(pose.leftKneeX <= 0 && pose.rightKneeX <= 0, 'Knees bend backward anatomically');
    assert.ok(pose.strokePulse >= 0 && pose.strokePulse <= 1.05);
    maxOut = Math.max(maxOut, pose.leftArmY);
    minKnee = Math.min(minKnee, pose.leftKneeX);
  }
  assert.ok(maxOut > 0.95, 'Arms sweep visibly wide outward during breaststroke');
  assert.ok(minKnee < -0.7, 'Frog kick gathers heels back visibly');

  const dive = evaluateBreaststrokePose('dive', 0.9, 3.8);
  assert.ok(dive.bodyPitchX < -0.82 && dive.bodyPitchX > -1.0);
  assert.ok(dive.leftKneeX <= 0 && dive.rightKneeX === dive.leftKneeX);
});
