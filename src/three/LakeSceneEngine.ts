import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type {
  AvatarCustomization,
  BoatSyncState,
  CoupleActivityKind,
  SeasonId,
  SmartContextAction,
  TargetFps,
  TimeMoodId,
  TraversalMode,
  WishLanternData,
} from '../game/protocol';
import {
  MOOD_PRESETS,
  SEASON_FESTIVALS,
  STAMINA_MAX,
  clampCameraSafeY,
  clampTargetFps,
  computeSmartContextAction,
  evaluateBreaststrokePose,
  findReachedGate,
  getNearestRegion,
  islandWalkHeightAt,
  lakebedHeightAt,
  resolveBoatStep,
  resolveCharacterStep,
  stepStamina,
  type CharacterStepState,
  type GateDefinition,
} from '../game/rules';
import { LakeAudioEngine } from './audio';
import { CHIBI_STANDING_FOOT_OFFSET, CHIBI_SUPINE_HALF_DEPTH } from './creaturesAndNpcs';
import { createWorldMaterials, type WorldMaterials } from './materials';
import {
  createLakebedSystem,
  createSkySystem,
  createWaterSystem,
  type LakebedSystem,
  type SkySystem,
  type WaterSystem,
} from './waterAndSky';
import { BOAT_METRICS, buildLakeWorld, createLanternMesh, type AmbientLantern, type WorldHandles } from './worldBuilder';

export type CameraMode = 'chase' | 'romantic' | 'firstPerson' | 'aerial';
export type FishingVisualState = 'idle' | 'casting' | 'waiting' | 'bite' | 'caught' | 'missed';

export type InteractActionKind =
  | 'cook'
  | 'sleep'
  | 'tea'
  | 'music'
  | 'chime'
  | 'lanternSpark'
  | 'fishing'
  | 'checkin'
  | 'creature'
  | 'npc'
  | 'sit_bench'
  | 'swing'
  | 'gather_item';

export interface InteractTargetInfo {
  action: InteractActionKind;
  spotId?: string;
  label: string;
  keyHint: string;
}

export interface EngineCallbacks {
  onOarStroke?: (side: 'left' | 'right', turnDir: number) => void;
  onBoatSync?: (state: {
    x: number;
    z: number;
    heading: number;
    speed: number;
    angularVel: number;
    leftOarPhase: number;
    rightOarPhase: number;
  }) => void;
  onGateReached?: (gate: GateDefinition) => void;
  onQuickAction?: (
    action:
      | 'lantern'
      | 'telepathy'
      | 'journal'
      | 'mood'
      | 'mute'
      | 'music'
      | 'pause'
      | 'dock'
      | 'camera'
      | 'fishing'
      | 'activities'
      | 'chat',
  ) => void;
  onWorldInteract?: (action: InteractActionKind, spotOrTargetId?: string) => void;
  onInteractTargetChange?: (target: InteractTargetInfo | null) => void;
  onSeatedPropChange?: (kind: 'bench' | 'swing' | null) => void;
  onAutoSteerStop?: () => void;
  onReelKey?: () => void;
  onReactionHotkey?: (index: number) => void;
  onPositionUpdate?: (pos: { x: number; z: number; heading: number }) => void;
  onTraversalChange?: (mode: TraversalMode) => void;
  onStaminaUpdate?: (stamina: number, exhausted: boolean) => void;
  onContextUpdate?: (action: SmartContextAction, playerPos: { x: number; y: number; z: number }) => void;
  onSlalomBuoyPassed?: (buoyIndex: number, completedCount: number, finished: boolean) => void;
  onOrbitChange?: (active: boolean) => void;
  onSleepChange?: (sleeping: boolean) => void;
  onFpsUpdate?: (fps: number) => void;
  onStartFromKey?: () => void;
}

const _camTarget = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _tempColor = new THREE.Color();
const _underwaterFogColor = new THREE.Color('#1d6574');
const _rodTipWorld = new THREE.Vector3();
const _bobberPos = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _seatWorldScratch = new THREE.Vector3();
const _seatQuatScratch = new THREE.Quaternion();
const _seatEulerScratch = new THREE.Euler(0, 0, 0, 'YXZ');
const _targetWorldPos = new THREE.Vector3();

export class LakeSceneEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sky: SkySystem;
  private water: WaterSystem;
  private lakebed: LakebedSystem;
  private mats: WorldMaterials;
  private world: WorldHandles;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;
  private audio: LakeAudioEngine;
  private isSoftwareGl: boolean;
  private composer: EffectComposer | null = null;
  private resizeObserver: ResizeObserver;

  private frameId = 0;
  private lastTimestamp = 0;
  private lastRenderAt = 0;
  private elapsed = 0;
  private disposed = false;

  private targetFps: TargetFps = 60;
  private fpsWindowFrames = 0;
  private fpsWindowStart = 0;
  private liveFps = 60;

  private mode: 'title' | 'playing' | 'paused' | 'gameover' = 'title';
  private cameraMode: CameraMode = 'firstPerson';
  private moodId: TimeMoodId = 'sunset';
  private moodBlend = 1;
  private partnerConnected = false;

  private fishingState: FishingVisualState = 'idle';
  private fishingCastAnim = 0;
  private fishingStateElapsed = 0;
  private bobberWorld = new THREE.Vector3(0, 0, 10);
  private baitStartWorld = new THREE.Vector3(0, -0.8, 10);
  private bobberPulse = 0;

  private holdHandsTimer = 0;
  private slowDanceTimer = 0;
  private stargazeTimer = 0;
  private cookTimer = 0;
  private musicTimer = 0;
  private petalsTimer = 0;
  private chimeTimer = 0;
  private feedFishTimer = 0;
  private isSleeping = false;
  private sleepBlend = 0;
  private currentRegionId = 'bridge';
  private heartBurstTimer = 0;
  private shootingStarSpawnTimer = 2.4;

  // Multi-mode traversal, stamina, chibi micro-expressions, seasons, cruises & slalom minigame
  private traversalMode: TraversalMode = 'boat';
  private playerState: CharacterStepState = { x: 0, y: 0.4, z: 14, heading: 0, mode: 'land', speed: 0 };
  private stamina = STAMINA_MAX;
  private lastReportedStamina = STAMINA_MAX;
  private staminaTimer = 0;
  private divePressed = false;
  private surfacePressed = false;
  private seasonId: SeasonId = 'spring';
  private bioluminescenceGoal = 0;
  private bioluminescenceCurrent = 0;
  private companionCreatureId: string | null = null;
  private slalomActive = false;
  private slalomPassed = new Set<string>();
  private blinkTimer = 2.6;
  private yawnTimer = 0;
  private stretchTimer = 0;
  private blushTimer = 0;

  private touchInput = { forward: 0, turn: 0, boost: false };
  private autoSteerTarget: { x: number; z: number } | null = null;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private pointerDownMoved = false;

  private boatState = {
    x: 0,
    z: 14,
    heading: 0,
    speed: 0,
    angularVel: 0,
    leftOarPhase: 0,
    rightOarPhase: 0,
  };
  private remoteBoatTarget: BoatSyncState | null = null;
  private completedGates = new Set<string>();
  private visitedCheckIns = new Set<string>();
  private wishLanterns: AmbientLantern[] = [];
  private wishLanternIds = new Set<string>();

  // Free-look orbit camera state
  private orbitYawGoal = 0;
  private orbitPitchGoal = 0;
  private orbitZoomGoal = 1;
  private orbitYaw = 0;
  private orbitPitch = 0;
  private orbitZoom = 1;
  private roamCamYaw = 0;
  private isDraggingOrbit = false;
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private orbitActiveNotified = false;

  private keys = new Set<string>();
  private strokeTimer = 0;
  private syncSendTimer = 0;
  private uiPosTimer = 0;
  private interactScanTimer = 0;
  private currentInteractTarget: InteractTargetInfo | null = null;
  private lastInteractTargetKey = '';
  private seatedProp: {
    kind: 'bench' | 'swing';
    spotId?: string;
    bench?: { group: THREE.Group; seatY: number; spotId: string };
    swing?: { pivot: THREE.Group; seat: THREE.Mesh; spotId: string; phase: number; boostTimer: number };
  } | null = null;
  private targetFov = 48;
  private cameraShake = 0;
  private oarImpulseBoost = 0;
  private oarRateLeft = 0;
  private oarRateRight = 0;
  private oarAmpLeft = 0;
  private oarAmpRight = 0;
  private p1RowLean = 0;
  private p2RowLean = 0;

  private callbacksRef: { current: EngineCallbacks };
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleBlurBound: () => void;
  private handleVisibilityBound: () => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleWheelBound: (e: WheelEvent) => void;
  private handleDblClickBound: () => void;

  constructor(container: HTMLElement, callbacksRef: { current: EngineCallbacks }) {
    this.container = container;
    this.callbacksRef = callbacksRef;
    this.audio = new LakeAudioEngine();

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = MOOD_PRESETS.sunset.exposure;
    this.renderer.setPixelRatio(this.computePixelRatio());
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('data-testid', 'lake-canvas');
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    const initialMood = MOOD_PRESETS.sunset;
    this.fog = new THREE.FogExp2(initialMood.fogColor, initialMood.fogDensity);
    this.scene.fog = this.fog;

    // Studio IBL reflections (tuned low so warm sunset key light carves rich natural shadows)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.26;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.25, 1400);
    // Hero title composition: boat in lower-right foreground, arch bridge & karsts beyond, calm sky upper-left
    this.camera.position.set(-7.5, 4.3, 24.5);
    this.camera.lookAt(1.8, 3.0, -14);

    // Warm/cool color-temperature lighting rig
    this.hemiLight = new THREE.HemisphereLight(
      initialMood.hemiSky,
      initialMood.hemiGround,
      initialMood.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(initialMood.sunColor, initialMood.sunIntensity);
    this.sunLight.position.set(28, 16, -42);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    const d = 42;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#7ea8dc', 0.65);
    this.rimLight.position.set(-28, 18, 28);
    this.scene.add(this.rimLight);

    this.mats = createWorldMaterials(this.renderer, this.isSoftwareGl);
    this.sky = createSkySystem(initialMood, this.mats.skyPhotoTex);
    this.scene.add(this.sky.mesh);
    this.sunLight.position.copy(this.sky.sunDirection).multiplyScalar(75);

    this.water = createWaterSystem(initialMood, this.mats.skyPhotoTex);
    this.scene.add(this.water.mesh);

    this.lakebed = createLakebedSystem(initialMood, this.isSoftwareGl);
    this.scene.add(this.lakebed.mesh);
    this.scene.add(this.lakebed.pebblesMesh);

    this.world = buildLakeWorld(this.mats, this.scene);

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.24, 0.45, 0.94));
      this.composer.addPass(new OutputPass());
      this.renderer.compile(this.scene, this.camera);
    }

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.handleKeyDownBound = (e) => this.onKeyDown(e);
    this.handleKeyUpBound = (e) => this.onKeyUp(e);
    this.handleBlurBound = () => {
      this.keys.clear();
      this.isDraggingOrbit = false;
      this.activePointerId = null;
    };
    this.handleVisibilityBound = () => {
      if (document.hidden) {
        this.keys.clear();
        this.isDraggingOrbit = false;
        this.activePointerId = null;
      }
    };
    this.handlePointerDownBound = (e) => this.onPointerDown(e);
    this.handlePointerMoveBound = (e) => this.onPointerMove(e);
    this.handlePointerUpBound = (e) => this.onPointerUp(e);
    this.handleWheelBound = (e) => this.onWheel(e);
    this.handleDblClickBound = () => {
      if (this.mode === 'playing') this.resetCameraOrbit();
    };

    canvas.style.cursor = 'grab';
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', this.handlePointerDownBound);
    canvas.addEventListener('pointermove', this.handlePointerMoveBound);
    canvas.addEventListener('pointerup', this.handlePointerUpBound);
    canvas.addEventListener('pointercancel', this.handlePointerUpBound);
    canvas.addEventListener('lostpointercapture', this.handlePointerUpBound);
    canvas.addEventListener('wheel', this.handleWheelBound, { passive: false });
    canvas.addEventListener('dblclick', this.handleDblClickBound);

    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    window.addEventListener('blur', this.handleBlurBound);
    document.addEventListener('visibilitychange', this.handleVisibilityBound);

    this.lastTimestamp = performance.now();
    this.lastRenderAt = this.lastTimestamp;
    this.fpsWindowStart = this.lastTimestamp;
    this.tick();
  }

  private computePixelRatio(): number {
    if (this.isSoftwareGl) return 1;
    const raw = window.devicePixelRatio || 1;
    if (this.targetFps === 120) return 1;
    if (this.targetFps === 45) return Math.min(raw, 2);
    return Math.min(raw, 1.5);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.computePixelRatio());
    this.renderer.setSize(width, height);
    this.composer?.setSize(width, height);
  }

  private onKeyDown(e: KeyboardEvent): void {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    this.audio.unlock();
    const code = e.code;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (this.mode === 'title' && (code === 'Enter' || code === 'Space')) {
      this.callbacksRef.current.onStartFromKey?.();
      return;
    }

    if (!e.repeat) {
      if (code === 'KeyP' || code === 'Escape') {
        this.callbacksRef.current.onQuickAction?.('pause');
        return;
      }
      if (code === 'KeyM') {
        this.callbacksRef.current.onQuickAction?.('mute');
        return;
      }
      if (code === 'KeyN') {
        this.callbacksRef.current.onQuickAction?.('music');
        return;
      }
      if (code === 'KeyT' && this.mode === 'playing') {
        this.callbacksRef.current.onQuickAction?.('mood');
        return;
      }
      if (code === 'KeyE' && this.mode === 'playing') {
        this.callbacksRef.current.onQuickAction?.('lantern');
        return;
      }
      if (code === 'KeyQ' && this.mode === 'playing') {
        this.callbacksRef.current.onQuickAction?.('telepathy');
        return;
      }
      if (code === 'KeyJ' && this.mode === 'playing') {
        this.callbacksRef.current.onQuickAction?.('journal');
        return;
      }
      if (code === 'KeyF' && this.mode === 'playing') {
        this.callbacksRef.current.onQuickAction?.('fishing');
        return;
      }
      if (code === 'KeyG' && this.mode === 'playing') {
        this.callbacksRef.current.onQuickAction?.('activities');
        return;
      }
      if (code === 'KeyC' && this.mode === 'playing') {
        this.callbacksRef.current.onQuickAction?.('camera');
        return;
      }
      if (code === 'KeyV' && this.mode === 'playing') {
        this.callbacksRef.current.onQuickAction?.('chat');
        return;
      }
      if (code === 'KeyR' && this.mode === 'playing') {
        this.resetCameraOrbit();
        return;
      }
      if (code === 'KeyH' && this.mode === 'playing') {
        this.callbacksRef.current.onQuickAction?.('dock');
        return;
      }
      if (code === 'KeyB' && this.mode === 'playing') {
        this.triggerCurrentInteractTarget();
        return;
      }
      if (code === 'Space' && this.mode === 'playing' && this.fishingState === 'bite') {
        this.callbacksRef.current.onReelKey?.();
        return;
      }
      if (this.mode === 'playing') {
        if (code === 'Digit1') this.callbacksRef.current.onReactionHotkey?.(0);
        if (code === 'Digit2') this.callbacksRef.current.onReactionHotkey?.(1);
        if (code === 'Digit3') this.callbacksRef.current.onReactionHotkey?.(2);
      }
    }

    this.keys.add(code);
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.mode !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.isDraggingOrbit = true;
    this.activePointerId = e.pointerId;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.pointerDownMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.renderer.domElement.style.cursor = 'grabbing';
    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture failure
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.isDraggingOrbit || this.activePointerId !== e.pointerId) return;
    if (Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY) > 6) {
      this.pointerDownMoved = true;
    }
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    const sens = this.cameraMode === 'firstPerson' ? 0.0052 : 0.0068;
    this.orbitYawGoal -= dx * sens;
    const minPitch = this.cameraMode === 'firstPerson' ? -0.48 : -0.26;
    const maxPitch = this.cameraMode === 'firstPerson' ? 0.68 : 0.72;
    this.orbitPitchGoal = THREE.MathUtils.clamp(
      this.orbitPitchGoal + dy * sens * (this.cameraMode === 'firstPerson' ? -0.85 : 0.9),
      minPitch,
      maxPitch,
    );
    this.notifyOrbitActive(true);
  }

  private onPointerUp(e: PointerEvent): void {
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    const wasTap = !this.pointerDownMoved && this.mode === 'playing' && this.isDraggingOrbit;
    this.isDraggingOrbit = false;
    this.activePointerId = null;
    this.renderer.domElement.style.cursor = 'grab';
    try {
      this.renderer.domElement.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (wasTap && this.world.interactiveObjects.length > 0) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        _pointerNdc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1,
        );
        _raycaster.setFromCamera(_pointerNdc, this.camera);
        const hits = _raycaster.intersectObjects(this.world.interactiveObjects, true);
        for (const hit of hits) {
          let cur: THREE.Object3D | null = hit.object;
          while (cur) {
            const act = cur.userData?.interact as
              | 'cook'
              | 'sleep'
              | 'tea'
              | 'music'
              | 'chime'
              | 'lanternSpark'
              | 'fishing'
              | 'checkin'
              | 'creature'
              | 'npc'
              | 'sit_bench'
              | 'swing'
              | 'gather_item'
              | undefined;
            if (act) {
              const targetId =
                (cur.userData?.spotId as string | undefined) ||
                (cur.userData?.creatureId as string | undefined) ||
                (cur.userData?.npcId as string | undefined);
              this.callbacksRef.current.onWorldInteract?.(act, targetId);
              return;
            }
            cur = cur.parent;
          }
        }
      }
    }
  }

  private onWheel(e: WheelEvent): void {
    if (this.mode !== 'playing') return;
    e.preventDefault();
    const delta = Math.sign(e.deltaY) * 0.1;
    this.orbitZoomGoal = THREE.MathUtils.clamp(this.orbitZoomGoal + delta, 0.62, 1.88);
    this.notifyOrbitActive(true);
  }

  private notifyOrbitActive(active: boolean): void {
    if (this.orbitActiveNotified !== active) {
      this.orbitActiveNotified = active;
      this.callbacksRef.current.onOrbitChange?.(active);
    }
  }

  public setMode(mode: 'title' | 'playing' | 'paused' | 'gameover'): void {
    this.mode = mode;
    if (mode === 'playing') {
      this.keys.clear();
      this.audio.unlock();
    } else if (mode === 'paused') {
      this.keys.clear();
    }
  }

  public setMood(mood: TimeMoodId): void {
    if (this.moodId === mood) return;
    this.moodId = mood;
    this.moodBlend = 0;
    this.audio.setMood(mood);
  }

  public setCameraMode(camMode: CameraMode): void {
    this.cameraMode = camMode;
    this.orbitYaw = 0;
    this.orbitPitch = 0;
    this.orbitZoom = 1;
    this.resetCameraOrbit();
  }

  public resetCameraOrbit(): void {
    this.orbitYawGoal = 0;
    this.orbitPitchGoal = 0;
    this.orbitZoomGoal = 1;
    this.notifyOrbitActive(false);
  }

  public setOrbitAngles(yaw: number, pitch: number, zoom = 1): void {
    this.orbitYawGoal = yaw;
    this.orbitPitchGoal = THREE.MathUtils.clamp(pitch, -0.45, 0.72);
    this.orbitZoomGoal = THREE.MathUtils.clamp(zoom, 0.55, 1.9);
    const active =
      Math.abs(yaw) > 0.02 || Math.abs(pitch) > 0.02 || Math.abs(zoom - 1) > 0.04;
    this.notifyOrbitActive(active);
  }

  public isOrbitActive(): boolean {
    return this.orbitActiveNotified;
  }

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  public setMusicEnabled(enabled: boolean): void {
    this.audio.setMusicEnabled(enabled);
  }

  public setTargetFps(fps: TargetFps): void {
    this.targetFps = clampTargetFps(fps);
    this.handleResize();
  }

  public getLiveFps(): number {
    return this.liveFps;
  }

  public playChapterUnlock(): void {
    this.audio.unlock();
    this.audio.playChapterUnlock();
  }

  public setPartnerConnected(connected: boolean): void {
    this.partnerConnected = connected;
  }

  public setSleeping(sleeping: boolean): void {
    if (this.isSleeping === sleeping) return;
    this.isSleeping = sleeping;
    if (sleeping) {
      this.audio.unlock();
      this.audio.playSleepLullaby();
      this.heartBurstTimer = Math.max(this.heartBurstTimer, 4.0);
    }
    this.callbacksRef.current.onSleepChange?.(sleeping);
  }

  public setFishingState(state: FishingVisualState): void {
    this.fishingState = state;
    this.fishingStateElapsed = 0;
    const rig = this.world.boat.fishingRig;
    const bait = this.world.baitFish;
    const visible = state !== 'idle';
    rig.group.visible = visible;
    rig.bobber.visible = state === 'waiting' || state === 'bite' || state === 'casting';
    rig.line.visible = state === 'waiting' || state === 'bite' || state === 'casting';

    if (state === 'idle') {
      bait.group.visible = false;
    } else if (state === 'casting') {
      this.fishingCastAnim = 1.0;
      const h = this.boatState.heading;
      const sinH = Math.sin(h);
      const cosH = Math.cos(h);
      // Land bobber gently ~5.5m forward-right of the bow
      this.bobberWorld.set(
        this.boatState.x - sinH * 5.2 + cosH * 2.2,
        0.04,
        this.boatState.z - cosH * 5.2 - sinH * 2.2,
      );
      // Spawn visible underwater fish ~4.4m out so player sees it swim in toward the hook before biting
      const approachAngle = h + (Math.random() > 0.5 ? 0.9 : -0.9);
      this.baitStartWorld.set(
        this.bobberWorld.x + Math.cos(approachAngle) * 4.4,
        -0.95,
        this.bobberWorld.z + Math.sin(approachAngle) * 4.4,
      );
      bait.group.position.copy(this.baitStartWorld);
      bait.group.visible = true;
      this.bobberPulse = 1.0;
      this.audio.unlock();
      this.audio.playCastSplash();
    } else if (state === 'bite') {
      bait.group.visible = true;
      this.bobberPulse = 1.0;
      this.audio.unlock();
      this.audio.playFishBite();
    } else if (state === 'caught') {
      bait.group.visible = true;
      this.audio.unlock();
      this.audio.playCatchFanfare();
      this.heartBurstTimer = Math.max(this.heartBurstTimer, 2.2);
    } else if (state === 'missed') {
      bait.group.visible = true;
    }
  }

  private spawnShootingStar(): void {
    const slot = this.world.shootingStars.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.duration = 0.85 + Math.random() * 0.45;
    const startX = -120 + Math.random() * 240;
    const startY = 58 + Math.random() * 48;
    const startZ = -185 - Math.random() * 65;
    slot.start.set(startX, startY, startZ);
    slot.vel.set(42 + Math.random() * 24, -18 - Math.random() * 10, 6);
    slot.line.position.copy(slot.start);
    slot.line.visible = true;
  }

  public setTouchInput(input: { forward: number; turn: number; boost?: boolean; dive?: boolean; surface?: boolean }): void {
    this.touchInput.forward = THREE.MathUtils.clamp(input.forward, -1, 1);
    this.touchInput.turn = THREE.MathUtils.clamp(input.turn, -1, 1);
    this.touchInput.boost = Boolean(input.boost);
    if (typeof input.dive === 'boolean') this.divePressed = input.dive;
    if (typeof input.surface === 'boolean') this.surfacePressed = input.surface;
  }

  public setAutoSteerTarget(target: { x: number; z: number } | null): void {
    this.autoSteerTarget = target ? { x: target.x, z: target.z } : null;
    if (target && this.traversalMode !== 'boat') {
      this.requestTraversal('board');
    }
  }

  public setAvatarCustomization(custom: AvatarCustomization): void {
    this.world.boat.partnerOneRig.applyCustomization(custom);
    this.world.roamAvatarRig.applyCustomization(custom);
  }

  public triggerMicroExpression(kind: 'yawn' | 'stretch' | 'blush'): void {
    if (kind === 'yawn') this.yawnTimer = 2.4;
    if (kind === 'stretch') this.stretchTimer = 2.4;
    if (kind === 'blush') this.blushTimer = 5.0;
  }

  public setStamina(value: number): void {
    this.stamina = THREE.MathUtils.clamp(value, 0, STAMINA_MAX);
  }

  public setSeason(season: SeasonId): void {
    this.seasonId = season;
    const def = SEASON_FESTIVALS.find((s) => s.id === season);
    if (def) {
      this.water.setSeasonTint(def.accentColor);
      const sakuraMat = this.world.sakuraPetals.material as THREE.PointsMaterial;
      sakuraMat.color.set(
        season === 'spring'
          ? '#ffd4e2'
          : season === 'summer'
            ? '#ffe87a'
            : season === 'autumn'
              ? '#f27c44'
              : '#eef8ff',
      );
      this.audio.unlock();
      this.audio.playFestivalChime();
    }
  }

  public setBioluminescence(level: number): void {
    this.bioluminescenceGoal = THREE.MathUtils.clamp(level, 0, 1);
  }

  public setCompanionCreature(creatureId: string | null): void {
    this.companionCreatureId = creatureId;
  }

  public triggerCreatureReaction(creatureId: string, reaction: 'love' | 'happy' | 'dislike'): void {
    const visual = this.world.loveCreatures.find((c) => c.def.id === creatureId);
    if (visual) {
      visual.animTimer = 3.2;
      visual.animReaction = reaction;
    }
    this.audio.unlock();
    this.audio.playCreatureSound(reaction);
    if (reaction === 'love') {
      this.blushTimer = Math.max(this.blushTimer, 3.0);
    }
  }

  public triggerNpcWave(npcId: string): void {
    const visual = this.world.npcs.find((n) => n.def.id === npcId);
    if (visual) {
      visual.waveTimer = 3.0;
    }
    this.audio.unlock();
    this.audio.playChime(5, 1.3);
  }

  public setSlalomActive(active: boolean): void {
    this.slalomActive = active;
    this.slalomPassed.clear();
    for (const b of this.world.slalomBuoys) {
      b.group.visible = active;
      b.passed = false;
      const mat = b.ring.material as THREE.MeshStandardMaterial;
      mat.color.set('#ffd178');
      mat.emissive.set('#ffaa44');
    }
    if (active && this.traversalMode !== 'boat') {
      this.requestTraversal('board');
    }
  }

  public requestTraversal(target: 'board' | 'disembark' | 'swim' | 'dive' | 'surface' | 'toggle'): void {
    this.audio.unlock();
    if (this.seatedProp) {
      this.clearSeatedProp();
    }
    if (target === 'board' || (target === 'toggle' && this.traversalMode !== 'boat')) {
      this.traversalMode = 'boat';
      this.world.roamAvatarRig.group.visible = false;
      this.world.boat.partnerOne.visible = true;
      this.audio.setUnderwater(false);
      this.audio.playFootstep('wood');
      this.callbacksRef.current.onTraversalChange?.('boat');
      return;
    }

    if (this.traversalMode === 'boat') {
      const sinH = Math.sin(this.boatState.heading);
      const cosH = Math.cos(this.boatState.heading);
      const exitX = this.boatState.x + cosH * 3.65;
      const exitZ = this.boatState.z - sinH * 3.65;
      const groundY = islandWalkHeightAt(exitX, exitZ);
      const enterLand = target === 'disembark' || (target !== 'swim' && groundY > -0.15);
      this.playerState = {
        x: exitX,
        z: exitZ,
        y: enterLand ? Math.max(0.05, groundY) : -0.26,
        heading: this.boatState.heading,
        mode: enterLand ? 'land' : 'swim',
        speed: 0,
      };
      this.traversalMode = this.playerState.mode;
      this.roamCamYaw = this.boatState.heading;
      this.setSleeping(false);
      this.world.boat.partnerOne.visible = false;
      this.world.roamAvatarRig.group.visible = true;
      if (!enterLand) this.audio.playSwimStroke();
      else this.audio.playFootstep('sand');
      this.callbacksRef.current.onTraversalChange?.(this.traversalMode);
      return;
    }

    if (target === 'dive') {
      const bed = lakebedHeightAt(this.playerState.x, this.playerState.z);
      if (bed < -0.9) {
        this.playerState.mode = 'dive';
        this.playerState.y = Math.min(-0.45, this.playerState.y);
        this.traversalMode = 'dive';
        this.audio.setUnderwater(true);
        this.audio.playDiveSplash();
        this.callbacksRef.current.onTraversalChange?.('dive');
      }
    } else if (target === 'surface') {
      this.playerState.mode = 'swim';
      this.playerState.y = -0.26;
      this.traversalMode = 'swim';
      this.audio.setUnderwater(false);
      this.audio.playSwimStroke();
      this.callbacksRef.current.onTraversalChange?.('swim');
    } else if (target === 'swim') {
      this.playerState.mode = 'swim';
      this.playerState.y = -0.26;
      this.traversalMode = 'swim';
      this.audio.setUnderwater(false);
      this.audio.playSwimStroke();
      this.callbacksRef.current.onTraversalChange?.('swim');
    }
  }

  private launchFirework(offsetIdx: number): void {
    const fw = this.world.fireworks[offsetIdx % this.world.fireworks.length];
    if (!fw) return;
    const h = this.boatState.heading;
    const sinH = Math.sin(h);
    const cosH = Math.cos(h);
    const lateral = (offsetIdx - 1) * 7.5;
    fw.origin.set(
      this.boatState.x - sinH * 22 + cosH * lateral,
      14 + offsetIdx * 2.5,
      this.boatState.z - cosH * 22 - sinH * lateral,
    );
    fw.points.position.copy(fw.origin);
    fw.active = true;
    fw.age = 0;
    fw.duration = 2.6;
    fw.points.visible = true;
    (fw.points.material as THREE.PointsMaterial).opacity = 0.96;

    const posAttr = fw.points.geometry.attributes.position as THREE.BufferAttribute;
    const posArr = posAttr.array as Float32Array;
    const count = fw.velocities.length / 3;
    for (let i = 0; i < count; i++) {
      posArr[i * 3] = 0;
      posArr[i * 3 + 1] = 0;
      posArr[i * 3 + 2] = 0;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 4.2 + Math.random() * 5.8;
      fw.velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      fw.velocities[i * 3 + 1] = Math.cos(phi) * spd + 2.4;
      fw.velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
    }
    posAttr.needsUpdate = true;
  }

  public triggerCoupleActivity(kind: CoupleActivityKind): void {
    this.audio.unlock();
    this.heartBurstTimer = 4.2;

    if (kind === 'hold_hands') {
      this.setSleeping(false);
      this.holdHandsTimer = 10.0;
      this.audio.playWarmMoment();
    } else if (kind === 'tea_toast') {
      // Keep the tea set grounded permanently on the low table; trigger warm heart glow & clink chime
      this.world.boat.teaSet.visible = true;
      this.blushTimer = Math.max(this.blushTimer, 3.0);
      this.audio.playTeaClink();
    } else if (kind === 'cook_meal') {
      this.setSleeping(false);
      this.cookTimer = 16.0;
      this.audio.playCookingSizzle();
    } else if (kind === 'nap_together') {
      this.setSleeping(!this.isSleeping);
    } else if (kind === 'stargaze') {
      this.stargazeTimer = 8.5;
      this.audio.playWarmMoment();
      for (let i = 0; i < 4; i++) {
        window.setTimeout(() => {
          if (!this.disposed) this.spawnShootingStar();
        }, i * 420);
      }
    } else if (kind === 'slow_dance') {
      this.setSleeping(false);
      this.slowDanceTimer = 9.0;
      this.audio.playSyncChord();
    } else if (kind === 'polaroid') {
      this.audio.playCameraShutter();
    } else if (kind === 'play_music') {
      this.setSleeping(false);
      this.musicTimer = 10.0;
      this.audio.playMusicNotes();
    } else if (kind === 'scatter_petals') {
      this.petalsTimer = 12.0;
      this.audio.playPetalBreeze();
    } else if (kind === 'light_fireworks') {
      this.audio.playFireworkBurst();
      this.launchFirework(0);
      for (let i = 1; i < 3; i++) {
        window.setTimeout(() => {
          if (!this.disposed) {
            this.launchFirework(i);
            this.audio.playFireworkBurst();
          }
        }, i * 420);
      }
    } else if (kind === 'ring_chime') {
      this.chimeTimer = 5.0;
      this.audio.playWishingBell();
    } else if (kind === 'feed_fish') {
      this.setSleeping(false);
      this.feedFishTimer = 12.0;
      this.audio.playFishFeedSplash();
    }
  }

  public capturePolaroidDataUrl(): string {
    this.audio.unlock();
    this.audio.playCameraShutter();
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    try {
      return this.renderer.domElement.toDataURL('image/jpeg', 0.92);
    } catch {
      return '';
    }
  }

  public applyRemoteBoat(state: BoatSyncState): void {
    this.remoteBoatTarget = state;
  }

  public triggerSyncPulse(side: 'left' | 'right', isSync: boolean): void {
    void side;
    this.oarImpulseBoost = Math.min(this.oarImpulseBoost + (isSync ? 0.65 : 0.25), 0.95);
    if (isSync) {
      this.cameraShake = Math.min(this.cameraShake + 0.14, 0.35);
      this.audio.playSyncChord();
    }
  }

  public markGateCompleted(gateId: string): void {
    this.completedGates.add(gateId);
    const visual = this.world.gates.find((g) => g.def.id === gateId);
    if (visual && !visual.completed) {
      visual.completed = true;
      this.audio.playSyncChord();
      this.cameraShake = Math.min(this.cameraShake + 0.16, 0.35);
    }
  }

  public triggerSwingBoost(spotId?: string): void {
    const target = spotId
      ? this.world.swings.find((s) => s.spotId === spotId)
      : this.world.swings[0];
    if (target) {
      target.boostTimer = 5.5;
    }
  }

  private clearSeatedProp(): void {
    if (!this.seatedProp) return;
    this.seatedProp = null;
    this.callbacksRef.current.onSeatedPropChange?.(null);
  }

  public enterWorldSeat(kind: 'bench' | 'swing', spotId?: string): void {
    if (kind === 'bench') {
      const bench =
        (spotId ? this.world.benches.find((b) => b.spotId === spotId) : undefined) ??
        this.world.benches[0];
      if (!bench) return;
      this.setSleeping(false);
      this.traversalMode = 'land';
      this.world.boat.partnerOne.visible = false;
      this.world.roamAvatarRig.group.visible = true;
      this.seatedProp = { kind: 'bench', spotId: bench.spotId, bench };
      this.playerState.mode = 'land';
      this.playerState.speed = 0;
      this.playerState.x = bench.group.position.x;
      this.playerState.y = bench.seatY;
      this.playerState.z = bench.group.position.z;
      this.playerState.heading = bench.group.rotation.y + Math.PI;
      this.roamCamYaw = this.playerState.heading;
      this.callbacksRef.current.onTraversalChange?.('land');
      this.callbacksRef.current.onSeatedPropChange?.('bench');
    } else {
      const swing =
        (spotId ? this.world.swings.find((s) => s.spotId === spotId) : undefined) ??
        this.world.swings[0];
      if (!swing) return;
      swing.boostTimer = 5.5;
      this.setSleeping(false);
      this.traversalMode = 'land';
      this.world.boat.partnerOne.visible = false;
      this.world.roamAvatarRig.group.visible = true;
      this.seatedProp = { kind: 'swing', spotId: swing.spotId, swing };
      swing.seat.getWorldPosition(_seatWorldScratch);
      swing.seat.getWorldQuaternion(_seatQuatScratch);
      _seatEulerScratch.setFromQuaternion(_seatQuatScratch, 'YXZ');
      this.playerState.mode = 'land';
      this.playerState.speed = 0;
      this.playerState.x = _seatWorldScratch.x;
      this.playerState.y = _seatWorldScratch.y + 0.05;
      this.playerState.z = _seatWorldScratch.z;
      this.playerState.heading = _seatEulerScratch.y;
      this.roamCamYaw = this.playerState.heading;
      this.callbacksRef.current.onTraversalChange?.('land');
      this.callbacksRef.current.onSeatedPropChange?.('swing');
    }
  }

  public triggerCurrentInteractTarget(): void {
    const t = this.currentInteractTarget;
    if (!t) return;
    this.callbacksRef.current.onWorldInteract?.(t.action, t.spotId);
  }

  private resolveInteractLabel(action: InteractActionKind, targetId?: string): string {
    switch (action) {
      case 'cook':
        return 'Nấu ăn trên thuyền';
      case 'sleep':
        return this.isSleeping ? 'Ngồi dậy đón gió' : 'Ngủ / Nghỉ trên thuyền';
      case 'tea':
        return 'Thưởng trà hoa sen';
      case 'music':
        return 'Gảy đàn bên sông';
      case 'chime':
        return 'Rung chuông ước';
      case 'lanternSpark':
        return 'Thả đèn hoa đăng';
      case 'fishing':
        return this.fishingState === 'bite' ? 'Giật cần ngay!' : 'Câu cá trên hồ';
      case 'sit_bench':
        return 'Ngồi ghế gỗ ngắm hồ';
      case 'swing':
        return 'Đu xích đu ven vịnh';
      case 'gather_item':
        return 'Nhặt kỷ vật ánh ngọc';
      case 'creature': {
        const cr = this.world.loveCreatures.find((c) => c.def.id === targetId);
        return cr ? `Vuốt ve ${cr.def.name}` : 'Chạm vào sinh vật';
      }
      case 'npc': {
        const npc = this.world.npcs.find((n) => n.def.id === targetId);
        return npc ? `Trò chuyện với ${npc.def.name}` : 'Trò chuyện';
      }
      case 'checkin': {
        const b = this.world.checkInBeacons.find((item) => item.spot.id === targetId);
        return b ? `Check-in ${b.spot.name}` : 'Check-in địa điểm';
      }
    }
  }

  private updateInteractTarget(): void {
    if (this.mode !== 'playing' || this.world.interactiveObjects.length === 0) {
      if (this.lastInteractTargetKey !== '') {
        this.lastInteractTargetKey = '';
        this.currentInteractTarget = null;
        this.callbacksRef.current.onInteractTargetChange?.(null);
      }
      return;
    }

    const originX = this.traversalMode === 'boat' ? this.boatState.x : this.playerState.x;
    const originZ = this.traversalMode === 'boat' ? this.boatState.z : this.playerState.z;

    let bestAction: InteractActionKind | null = null;
    let bestSpotId: string | undefined;

    // 1) UE5 center-reticle raycast trace (prioritizes what player directly looks at)
    _pointerNdc.set(0, 0);
    _raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = _raycaster.intersectObjects(this.world.interactiveObjects, true);
    for (const hit of hits) {
      if (hit.distance > 16) break;
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        const act = cur.userData?.interact as InteractActionKind | undefined;
        if (act) {
          const tid =
            (cur.userData?.spotId as string | undefined) ||
            (cur.userData?.creatureId as string | undefined) ||
            (cur.userData?.npcId as string | undefined);
          if (act === 'gather_item' && tid) {
            const col = this.world.collectibles.find((c) => c.spotId === tid);
            if (col?.collected) break;
          }
          const isBoatProp =
            act === 'cook' || act === 'sleep' || act === 'tea' || act === 'music' || act === 'chime' || act === 'lanternSpark';
          if (isBoatProp && hit.distance > 5.5) break;
          bestAction = act;
          bestSpotId = tid;
          break;
        }
        cur = cur.parent;
      }
      if (bestAction) break;
    }

    // 2) Fallback: closest world interactive prop within natural reach (non-boat props)
    if (!bestAction) {
      let bestDistSq = 10.5 * 10.5;
      for (const obj of this.world.interactiveObjects) {
        const act = obj.userData?.interact as InteractActionKind | undefined;
        if (!act) continue;
        if (
          act === 'cook' ||
          act === 'sleep' ||
          act === 'tea' ||
          act === 'music' ||
          act === 'chime' ||
          act === 'lanternSpark'
        ) {
          continue;
        }
        const tid =
          (obj.userData?.spotId as string | undefined) ||
          (obj.userData?.creatureId as string | undefined) ||
          (obj.userData?.npcId as string | undefined);
        if (act === 'gather_item' && tid) {
          const col = this.world.collectibles.find((c) => c.spotId === tid);
          if (col?.collected) continue;
        }
        if (act === 'checkin' && tid && this.visitedCheckIns.has(tid)) continue;
        obj.getWorldPosition(_targetWorldPos);
        const dx = _targetWorldPos.x - originX;
        const dz = _targetWorldPos.z - originZ;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestAction = act;
          bestSpotId = tid;
        }
      }
    }

    const nextKey = bestAction ? `${bestAction}:${bestSpotId ?? ''}` : '';
    if (nextKey !== this.lastInteractTargetKey) {
      this.lastInteractTargetKey = nextKey;
      if (bestAction) {
        this.currentInteractTarget = {
          action: bestAction,
          spotId: bestSpotId,
          label: this.resolveInteractLabel(bestAction, bestSpotId),
          keyHint: 'B',
        };
      } else {
        this.currentInteractTarget = null;
      }
      this.callbacksRef.current.onInteractTargetChange?.(this.currentInteractTarget);
    }
  }

  private spawnSplashBurst(x: number, y: number, z: number, count: number, strength: number): void {
    const sp = this.world.splashParticles;
    const posAttr = sp.points.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const total = sp.ages.length;
    for (let i = 0; i < count; i++) {
      const idx = sp.cursor % total;
      sp.cursor = (sp.cursor + 1) % total;
      const ang = Math.random() * Math.PI * 2;
      const horiz = (0.8 + Math.random() * 1.4) * strength;
      arr[idx * 3] = x + Math.cos(ang) * 0.25;
      arr[idx * 3 + 1] = y + 0.06;
      arr[idx * 3 + 2] = z + Math.sin(ang) * 0.25;
      sp.velocities[idx * 3] = Math.cos(ang) * horiz;
      sp.velocities[idx * 3 + 1] = (1.6 + Math.random() * 1.9) * strength;
      sp.velocities[idx * 3 + 2] = Math.sin(ang) * horiz;
      sp.ages[idx] = 0;
    }
    posAttr.needsUpdate = true;
  }

  public markCollectibleGathered(spotId?: string): boolean {
    if (!spotId) return false;
    const item = this.world.collectibles.find((c) => c.spotId === spotId);
    if (!item || item.collected) return false;
    item.collected = true;
    item.group.visible = false;
    return true;
  }

  public markCheckInVisited(spotId: string): void {
    this.visitedCheckIns.add(spotId);
    const beacon = this.world.checkInBeacons.find((b) => b.spot.id === spotId);
    if (beacon) {
      const mat = beacon.ring.material as THREE.MeshStandardMaterial;
      mat.color?.set('#79b897');
      if ('emissive' in mat && mat.emissive) {
        mat.emissive.set('#4c9e78');
        mat.emissiveIntensity = 0.5;
      }
      mat.opacity = 0.52;
    }
  }

  public resetSession(): void {
    this.boatState = {
      x: 0,
      z: 14,
      heading: 0,
      speed: 0,
      angularVel: 0,
      leftOarPhase: 0,
      rightOarPhase: 0,
    };
    this.remoteBoatTarget = null;
    this.autoSteerTarget = null;
    this.clearSeatedProp();
    this.currentInteractTarget = null;
    this.lastInteractTargetKey = '';
    this.callbacksRef.current.onInteractTargetChange?.(null);
    this.completedGates.clear();
    this.visitedCheckIns.clear();
    for (const g of this.world.gates) {
      g.completed = false;
      g.glowSprite.material.opacity = 0.48;
      g.glowSprite.scale.set(5.2, 2.2, 1);
    }
    for (const b of this.world.checkInBeacons) {
      const mat = b.ring.material as THREE.MeshStandardMaterial;
      mat.color?.set('#f5b8c6');
      if ('emissive' in mat && mat.emissive) {
        mat.emissive.set('#f08ea8');
        mat.emissiveIntensity = 1.0;
      }
      mat.opacity = 0.82;
    }
  }

  public spawnWishLantern(lantern: WishLanternData): void {
    if (this.wishLanternIds.has(lantern.id)) return;
    this.wishLanternIds.add(lantern.id);
    const mesh = createLanternMesh(this.mats, lantern.hue, 1.3);
    mesh.position.set(lantern.x, lantern.y, lantern.z);
    this.scene.add(mesh);
    this.wishLanterns.push({
      group: mesh,
      baseX: lantern.x,
      baseZ: lantern.z,
      baseY: lantern.y,
      phase: Math.random() * Math.PI * 2,
      rising: true,
      riseSpeed: 0.75 + Math.random() * 0.25,
      driftX: (Math.random() - 0.5) * 0.4,
      driftZ: -0.25,
    });
    if (this.wishLanterns.length > 36) {
      const oldest = this.wishLanterns.shift();
      if (oldest) this.scene.remove(oldest.group);
    }
    this.audio.playLanternRelease();
  }

  public getBoatPosition(): { x: number; z: number } {
    return { x: this.boatState.x, z: this.boatState.z };
  }

  public playReactionChime(kindIndex: number): void {
    this.audio.unlock();
    this.audio.playChime(3 + kindIndex, 0.9);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 85);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateLightingMood(dt: number): void {
    const mood = MOOD_PRESETS[this.moodId];
    const alpha = this.moodBlend < 1 ? 1 - Math.exp(-5.5 * dt) : 1;
    this.moodBlend = Math.min(1, this.moodBlend + dt * 2.2);

    this.sky.applyMood(mood, alpha);
    this.water.applyMood(mood, alpha);
    this.lakebed.applyMood(mood, alpha);

    _tempColor.set(mood.sunColor);
    this.sunLight.color.lerp(_tempColor, alpha);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, mood.sunIntensity, alpha);
    this.sunLight.position.copy(this.sky.sunDirection).multiplyScalar(75);

    _tempColor.set(mood.hemiSky);
    this.hemiLight.color.lerp(_tempColor, alpha);
    _tempColor.set(mood.hemiGround);
    this.hemiLight.groundColor.lerp(_tempColor, alpha);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, mood.hemiIntensity, alpha);

    if (this.traversalMode === 'dive') {
      this.fog.color.lerp(_underwaterFogColor, alpha);
      this.fog.density = THREE.MathUtils.lerp(this.fog.density, Math.max(0.011, mood.fogDensity * 3.2), alpha);
    } else {
      _tempColor.set(mood.fogColor);
      this.fog.color.lerp(_tempColor, alpha);
      this.fog.density = THREE.MathUtils.lerp(this.fog.density, mood.fogDensity, alpha);
    }

    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(
      this.renderer.toneMappingExposure,
      mood.exposure,
      alpha,
    );

    const glowStrength = mood.lanternGlow;
    const tNow = this.elapsed;
    for (let i = 0; i < this.world.lanternLights.length; i++) {
      const light = this.world.lanternLights[i];
      // Subtle organic candle/lantern micro-flicker
      const flicker = 1 + Math.sin(tNow * 6.2 + i * 2.1) * 0.045 + Math.cos(tNow * 11.4 + i) * 0.02;
      light.intensity = THREE.MathUtils.lerp(light.intensity, glowStrength * 3.4 * flicker, alpha);
    }
    for (const sprite of this.world.lanternGlowSprites) {
      sprite.material.opacity = THREE.MathUtils.lerp(
        sprite.material.opacity,
        Math.min(0.95, 0.42 + glowStrength * 0.2),
        alpha,
      );
    }

    // Fade volumetric sun god-rays gracefully from sunset -> twilight -> night
    const rayTarget = mood.id === 'sunset' ? 0.08 : mood.id === 'twilight' ? 0.025 : 0.0;
    for (const mat of this.world.godRayMaterials) {
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, rayTarget, alpha);
    }
    this.world.godRays.visible = this.world.godRayMaterials[0]?.opacity > 0.004;
  }

  private updateGameplay(dt: number): void {
    let kbForward = 0;
    let kbTurn = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbForward -= 0.7;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbTurn += 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbTurn -= 1;

    const hasManualInput =
      Math.abs(kbForward) > 0.05 ||
      Math.abs(kbTurn) > 0.05 ||
      Math.abs(this.touchInput.forward) > 0.05 ||
      Math.abs(this.touchInput.turn) > 0.05;

    let forward = THREE.MathUtils.clamp(kbForward + this.touchInput.forward, -1, 1);
    let turn = THREE.MathUtils.clamp(kbTurn + this.touchInput.turn, -1, 1);
    // Preserve pure 360-degree circular vector magnitude on diagonals without shrinking backward angles
    const inputMag = Math.hypot(forward, turn);
    if (inputMag > 1) {
      forward /= inputMag;
      turn /= inputMag;
    }
    const wantsBoost = this.keys.has('Space') || this.touchInput.boost || this.oarImpulseBoost > 0.2;
    const canBoost = wantsBoost && this.stamina > 6;
    const isMovingInput = Math.abs(forward) > 0.05 || Math.abs(turn) > 0.05;

    // Update stamina & emit throttled telemetry
    const stamRes = stepStamina(this.stamina, {
      isSleeping: this.isSleeping,
      isSprinting: canBoost,
      mode: this.traversalMode,
      isMoving: isMovingInput,
      dt,
    });
    this.stamina = stamRes.stamina;
    this.staminaTimer += dt;
    if (this.staminaTimer >= 0.16 && Math.abs(this.stamina - this.lastReportedStamina) >= 0.4) {
      this.staminaTimer = 0;
      this.lastReportedStamina = this.stamina;
      this.callbacksRef.current.onStaminaUpdate?.(this.stamina, stamRes.exhausted);
    }

    if (this.traversalMode === 'boat') {
      if (hasManualInput && this.autoSteerTarget) {
        this.autoSteerTarget = null;
        this.callbacksRef.current.onAutoSteerStop?.();
      } else if (!hasManualInput && this.autoSteerTarget) {
        const dx = this.autoSteerTarget.x - this.boatState.x;
        const dz = this.autoSteerTarget.z - this.boatState.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 8.0) {
          this.autoSteerTarget = null;
          this.callbacksRef.current.onAutoSteerStop?.();
        } else {
          const desiredHeading = Math.atan2(-dx, -dz);
          const delta = Math.atan2(
            Math.sin(desiredHeading - this.boatState.heading),
            Math.cos(desiredHeading - this.boatState.heading),
          );
          turn = THREE.MathUtils.clamp(delta * 1.45, -1, 1);
          forward = Math.abs(delta) > 1.2 ? 0.35 : 0.92;
        }
      }

      if (this.isSleeping && isMovingInput) {
        this.setSleeping(false);
      }

      if (this.oarImpulseBoost > 0) {
        forward = Math.max(forward, this.oarImpulseBoost * 0.65);
        this.oarImpulseBoost = Math.max(0, this.oarImpulseBoost - dt * 1.4);
      }

      const next = resolveBoatStep(this.boatState, { forward, turn, boost: canBoost }, dt);
      this.boatState.x = next.x;
      this.boatState.z = next.z;
      this.boatState.heading = next.heading;
      this.boatState.speed = next.speed;
      this.boatState.angularVel = next.angularVel;

      // Sync player coordinates cleanly with boat while seated
      this.playerState.x = next.x;
      this.playerState.z = next.z;
      this.playerState.y = 0.4;
      this.playerState.heading = next.heading;

      if (this.remoteBoatTarget && Math.abs(forward) === 0 && Math.abs(turn) === 0) {
        const blend = 1 - Math.exp(-3.8 * dt);
        this.boatState.x = THREE.MathUtils.lerp(this.boatState.x, this.remoteBoatTarget.x, blend);
        this.boatState.z = THREE.MathUtils.lerp(this.boatState.z, this.remoteBoatTarget.z, blend);
        this.boatState.heading = THREE.MathUtils.lerp(this.boatState.heading, this.remoteBoatTarget.heading, blend);
      }

      const fwdMag = Math.abs(forward);
      const baseRate = fwdMag * (canBoost ? 2.6 : 2.05);
      const targetRateL = isMovingInput ? baseRate + (turn < 0 ? 1.55 : turn > 0 ? 0.35 : 0) : 0;
      const targetRateR = isMovingInput ? baseRate + (turn > 0 ? 1.55 : turn < 0 ? 0.35 : 0) : 0;

      this.oarRateLeft = THREE.MathUtils.damp(this.oarRateLeft, targetRateL, 3.2, dt);
      this.oarRateRight = THREE.MathUtils.damp(this.oarRateRight, targetRateR, 3.2, dt);
      this.oarAmpLeft = THREE.MathUtils.damp(this.oarAmpLeft, targetRateL > 0.05 ? 1 : 0, 2.8, dt);
      this.oarAmpRight = THREE.MathUtils.damp(this.oarAmpRight, targetRateR > 0.05 ? 1 : 0, 2.8, dt);

      this.boatState.leftOarPhase += dt * this.oarRateLeft;
      this.boatState.rightOarPhase += dt * this.oarRateRight;

      if (isMovingInput) {
        this.strokeTimer += dt;
        if (this.strokeTimer >= 1.45) {
          this.strokeTimer = 0;
          const side: 'left' | 'right' =
            turn > 0 ? 'right' : turn < 0 ? 'left' : Math.random() > 0.5 ? 'left' : 'right';
          this.audio.playOarSplash(canBoost ? 0.95 : 0.72);
          const sideSign = side === 'left' ? -1 : 1;
          const cosH = Math.cos(this.boatState.heading);
          const sinH = Math.sin(this.boatState.heading);
          this.spawnSplashBurst(
            this.boatState.x + cosH * sideSign * 1.45,
            0.05,
            this.boatState.z - sinH * sideSign * 1.45,
            10,
            canBoost ? 1.15 : 0.85,
          );
          this.callbacksRef.current.onOarStroke?.(side, turn);
        }
      } else {
        this.strokeTimer = Math.min(this.strokeTimer, 0.9);
      }

      // Check Slalom Minigame buoys
      if (this.slalomActive) {
        for (const b of this.world.slalomBuoys) {
          if (b.passed) continue;
          const d = Math.hypot(this.boatState.x - b.def.x, this.boatState.z - b.def.z);
          if (d <= b.def.radius) {
            b.passed = true;
            this.slalomPassed.add(b.def.id);
            const mat = b.ring.material as THREE.MeshStandardMaterial;
            mat.color.set('#7be0a5');
            mat.emissive.set('#4cc484');
            this.audio.playSyncChord();
            const completedCount = this.slalomPassed.size;
            const finished = completedCount >= this.world.slalomBuoys.length;
            this.callbacksRef.current.onSlalomBuoyPassed?.(b.def.index, completedCount, finished);
          }
        }
      }
    } else {
      // True 360-degree camera-relative movement (decoupled from boat heading & character turn to prevent spin feedback!)
      const romOffset = this.cameraMode === 'romantic' ? 0.36 : 0;
      const yawRef = this.roamCamYaw + romOffset + this.orbitYaw;
      const forwardWorldX = -Math.sin(yawRef);
      const forwardWorldZ = -Math.cos(yawRef);
      const rightWorldX = Math.cos(yawRef);
      const rightWorldZ = -Math.sin(yawRef);
      // Note: turn > 0 means left (-rightWorld); forward > 0 means straight ahead of camera
      const strafe = -turn;
      const moveX = forwardWorldX * forward + rightWorldX * strafe;
      const moveZ = forwardWorldZ * forward + rightWorldZ * strafe;

      if (this.seatedProp) {
        if (hasManualInput) {
          this.clearSeatedProp();
        } else {
          this.playerState.speed = 0;
          // Damp boat drift slowly when player stepped off
          this.boatState.speed *= Math.pow(0.92, dt * 60 * 0.25);
          // Skip walk/swim step while physically seated on bench or swing
          this.syncSendTimer += dt;
          if (this.syncSendTimer >= 0.1 && (Math.abs(this.boatState.speed) > 0.05 || Math.abs(this.boatState.angularVel) > 0.05)) {
            this.syncSendTimer = 0;
            this.callbacksRef.current.onBoatSync?.({ ...this.boatState });
          }
          return;
        }
      }
      const wantsDive = this.keys.has('KeyZ') || this.divePressed;
      const wantsSurface = this.keys.has('KeyX') || this.surfacePressed || (this.playerState.mode === 'dive' && wantsBoost);
      const prevMode = this.playerState.mode;
      this.playerState = resolveCharacterStep(
        this.playerState,
        {
          moveX,
          moveZ,
          boost: canBoost,
          dive: wantsDive,
          surface: wantsSurface,
        },
        dt,
      );
      if (this.playerState.mode !== prevMode) {
        this.traversalMode = this.playerState.mode;
        this.audio.setUnderwater(this.traversalMode === 'dive');
        if (this.traversalMode === 'dive') {
          this.audio.playDiveSplash();
          this.spawnSplashBurst(this.playerState.x, 0.05, this.playerState.z, 16, 1.25);
        } else if (this.traversalMode === 'swim') {
          this.audio.playSwimStroke();
          this.spawnSplashBurst(this.playerState.x, 0.04, this.playerState.z, 10, 0.85);
        }
        this.callbacksRef.current.onTraversalChange?.(this.traversalMode);
      } else if (this.playerState.speed > 0.6) {
        if (this.playerState.wading) this.audio.playWadeSplash();
        else if (this.traversalMode === 'land') this.audio.playFootstep('sand');
        else this.audio.playSwimStroke();
      }
      // Damp boat drift slowly when player stepped off
      this.boatState.speed *= Math.pow(0.92, dt * 60 * 0.25);
    }

    // Check lotus lantern gate checkpoints
    const reached = findReachedGate(this.boatState.x, this.boatState.z, this.completedGates);
    if (reached) {
      this.markGateCompleted(reached.id);
      this.callbacksRef.current.onGateReached?.(reached);
    }

    // Throttled multiplayer state sync (~10Hz)
    this.syncSendTimer += dt;
    if (this.syncSendTimer >= 0.1 && (Math.abs(this.boatState.speed) > 0.05 || Math.abs(this.boatState.angularVel) > 0.05)) {
      this.syncSendTimer = 0;
      this.callbacksRef.current.onBoatSync?.({ ...this.boatState });
    }
  }

  private updateWorldVisuals(dt: number): void {
    const t = this.elapsed;
    const { boat } = this.world;

    const swayDance = this.slowDanceTimer > 0 ? Math.sin(t * 2.1) * 0.055 : 0;
    if (this.slowDanceTimer > 0) this.slowDanceTimer = Math.max(0, this.slowDanceTimer - dt);
    if (this.holdHandsTimer > 0) this.holdHandsTimer = Math.max(0, this.holdHandsTimer - dt);
    if (this.stargazeTimer > 0) this.stargazeTimer = Math.max(0, this.stargazeTimer - dt);
    if (this.cookTimer > 0) this.cookTimer = Math.max(0, this.cookTimer - dt);
    if (this.musicTimer > 0) this.musicTimer = Math.max(0, this.musicTimer - dt);
    if (this.petalsTimer > 0) this.petalsTimer = Math.max(0, this.petalsTimer - dt);
    if (this.chimeTimer > 0) this.chimeTimer = Math.max(0, this.chimeTimer - dt);
    if (this.feedFishTimer > 0) this.feedFishTimer = Math.max(0, this.feedFishTimer - dt);
    if (this.heartBurstTimer > 0) this.heartBurstTimer = Math.max(0, this.heartBurstTimer - dt);

    boat.root.position.set(this.boatState.x, 0.05 + Math.sin(t * 1.05) * 0.025, this.boatState.z);
    boat.root.rotation.y = this.boatState.heading;
    boat.hullTilt.rotation.z = Math.sin(t * 0.85) * 0.02 + this.boatState.angularVel * -0.04 + swayDance;
    boat.hullTilt.rotation.x = Math.cos(t * 1.0) * 0.012 - this.boatState.speed * 0.008;

    // Swinging bow lantern physics
    boat.bowLanternSwing.rotation.z = Math.sin(t * 1.8) * 0.05 + this.boatState.angularVel * 0.09 + swayDance * 0.7;
    boat.bowLanternSwing.rotation.x = Math.cos(t * 1.5) * 0.04 - this.boatState.speed * 0.012;

    // Slow, silky oar rowing & feathering motion
    const ampL = 0.22 + 0.78 * this.oarAmpLeft;
    const ampR = 0.22 + 0.78 * this.oarAmpRight;
    boat.leftOarPivot.rotation.y = Math.sin(this.boatState.leftOarPhase) * 0.36 * ampL;
    boat.leftOarPivot.rotation.z = (Math.cos(this.boatState.leftOarPhase) * 0.5 + 0.5) * 0.19 * ampL;
    boat.leftOarPivot.rotation.x = Math.cos(this.boatState.leftOarPhase) * 0.16 * this.oarAmpLeft;
    boat.rightOarPivot.rotation.y = -Math.sin(this.boatState.rightOarPhase) * 0.36 * ampR;
    boat.rightOarPivot.rotation.z = -(Math.cos(this.boatState.rightOarPhase) * 0.5 + 0.5) * 0.19 * ampR;
    boat.rightOarPivot.rotation.x = Math.cos(this.boatState.rightOarPhase) * 0.16 * this.oarAmpRight;

    // Smooth transition arc when entering/exiting sleep so torso/legs never dip through mattress or bed frame
    const sleepGoal = this.isSleeping ? 1 : 0;
    const prevSleepBlend = this.sleepBlend;
    this.sleepBlend = THREE.MathUtils.damp(this.sleepBlend, sleepGoal, 4.4, dt);
    const sleepArcLift = Math.sin(this.sleepBlend * Math.PI) * 0.11;
    const seatedY = BOAT_METRICS.seatCushionTopY;
    // Supine back (local +Z = 0.185) rests flush ON TOP of quilt without sinking through or hovering
    const supineY = BOAT_METRICS.berthQuiltTopY + Math.max(CHIBI_SUPINE_HALF_DEPTH - 0.013, 0.17);
    const seatedZ = BOAT_METRICS.seatZ;
    // Chibi head center is +0.71m along torso +Y -> align head dead-center on pillow!
    const supineZ = BOAT_METRICS.berthPillowZ - 0.71;

    // 1-vs-2 STRICT boat occupants: solo sits centered; partner appears when connected!
    boat.partnerTwoVisibleGroup.visible = this.partnerConnected;
    const p1TargetX = this.isSleeping
      ? (this.partnerConnected ? -BOAT_METRICS.pillowOffsetX : 0.0)
      : (this.partnerConnected ? (this.holdHandsTimer > 0 ? -0.22 : -BOAT_METRICS.pillowOffsetX) : 0.0);
    const p2TargetX = this.isSleeping
      ? BOAT_METRICS.pillowOffsetX
      : (this.holdHandsTimer > 0 ? 0.22 : BOAT_METRICS.pillowOffsetX);
    const p1TargetY = THREE.MathUtils.lerp(seatedY, supineY, this.sleepBlend) + (Math.abs(this.sleepBlend - prevSleepBlend) > 0.0005 ? sleepArcLift : 0);
    const p2TargetY = p1TargetY;
    const p1TargetZ = THREE.MathUtils.lerp(seatedZ, supineZ, this.sleepBlend);
    const p2TargetZ = THREE.MathUtils.lerp(seatedZ, supineZ, this.sleepBlend);

    const postureLerp = Math.min(1, dt * 6.0);
    boat.partnerOne.position.x = THREE.MathUtils.lerp(boat.partnerOne.position.x, p1TargetX, postureLerp);
    boat.partnerOne.position.y = THREE.MathUtils.lerp(boat.partnerOne.position.y, p1TargetY, Math.min(1, dt * 12));
    boat.partnerOne.position.z = THREE.MathUtils.lerp(boat.partnerOne.position.z, p1TargetZ, Math.min(1, dt * 10));
    boat.partnerTwo.position.x = THREE.MathUtils.lerp(boat.partnerTwo.position.x, p2TargetX, postureLerp);
    boat.partnerTwo.position.y = THREE.MathUtils.lerp(boat.partnerTwo.position.y, p2TargetY, Math.min(1, dt * 12));
    boat.partnerTwo.position.z = THREE.MathUtils.lerp(boat.partnerTwo.position.z, p2TargetZ, Math.min(1, dt * 10));

    // Play Together cozy supine pose: flat on mattress/quilt with gentle chest breathing
    const p1LeanTarget = Math.sin(this.boatState.leftOarPhase) * 0.055 * this.oarAmpLeft;
    const p2LeanTarget = Math.sin(this.boatState.rightOarPhase + 0.25) * 0.055 * this.oarAmpRight;
    this.p1RowLean = THREE.MathUtils.damp(this.p1RowLean, p1LeanTarget, 5.5, dt);
    this.p2RowLean = THREE.MathUtils.damp(this.p2RowLean, p2LeanTarget, 5.5, dt);
    const p1PitchTarget = this.isSleeping
      ? Math.PI / 2 - 0.02 + Math.sin(t * 1.1) * 0.012
      : this.p1RowLean + Math.sin(t * 1.15) * 0.014;
    const p2PitchTarget = this.isSleeping
      ? Math.PI / 2 - 0.02 + Math.cos(t * 1.1) * 0.012
      : this.p2RowLean + Math.cos(t * 1.05) * 0.014;
    boat.partnerOne.rotation.x = THREE.MathUtils.lerp(boat.partnerOne.rotation.x, p1PitchTarget, postureLerp);
    boat.partnerTwo.rotation.x = THREE.MathUtils.lerp(boat.partnerTwo.rotation.x, p2PitchTarget, postureLerp);
    boat.partnerOne.rotation.z = this.isSleeping
      ? (this.partnerConnected ? -0.05 : 0)
      : (this.holdHandsTimer > 0 && this.partnerConnected ? -0.09 : swayDance * 0.6);
    boat.partnerTwo.rotation.z = this.isSleeping
      ? 0.05
      : (this.holdHandsTimer > 0 ? 0.09 : swayDance * 0.6);

    // Play Together relaxed straight-leg sleeping pose (head centered on pillow, arms resting gently beside chest/quilt)
    const hipGoal = this.isSleeping ? -Math.PI / 2 : 0;
    const kneeGoal = this.isSleeping ? 0.06 : -Math.PI / 2 + 0.12;
    const armSleepGoal = 0.34;
    const p1ArmGoal = this.isSleeping ? armSleepGoal + Math.sin(t * 1.1) * 0.02 : Math.sin(this.boatState.leftOarPhase) * 0.12 * this.oarAmpLeft;
    const p2ArmGoal = this.isSleeping ? armSleepGoal + Math.cos(t * 1.1) * 0.02 : Math.sin(this.boatState.rightOarPhase) * 0.12 * this.oarAmpRight;

    const p1Rig = boat.partnerOneRig;
    p1Rig.legsPivot.rotation.x = THREE.MathUtils.lerp(p1Rig.legsPivot.rotation.x, hipGoal, postureLerp);
    p1Rig.leftKneePivot.rotation.x = THREE.MathUtils.lerp(p1Rig.leftKneePivot.rotation.x, kneeGoal, postureLerp);
    p1Rig.rightKneePivot.rotation.x = THREE.MathUtils.lerp(p1Rig.rightKneePivot.rotation.x, kneeGoal, postureLerp);
    p1Rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(p1Rig.leftArmPivot.rotation.x, p1ArmGoal, postureLerp);
    p1Rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(p1Rig.rightArmPivot.rotation.x, p1ArmGoal, postureLerp);
    p1Rig.leftArmPivot.rotation.y = 0;
    p1Rig.rightArmPivot.rotation.y = 0;
    p1Rig.leftArmPivot.rotation.z = THREE.MathUtils.lerp(p1Rig.leftArmPivot.rotation.z, this.isSleeping ? -0.22 : 0, postureLerp);
    p1Rig.rightArmPivot.rotation.z = THREE.MathUtils.lerp(p1Rig.rightArmPivot.rotation.z, this.isSleeping ? 0.22 : 0, postureLerp);
    p1Rig.headGroup.rotation.y = THREE.MathUtils.lerp(
      p1Rig.headGroup.rotation.y,
      this.isSleeping && this.partnerConnected ? -0.14 : 0,
      postureLerp,
    );
    p1Rig.headGroup.rotation.x = THREE.MathUtils.lerp(p1Rig.headGroup.rotation.x, this.isSleeping ? -0.06 : 0, postureLerp);
    p1Rig.headGroup.rotation.z = THREE.MathUtils.lerp(
      p1Rig.headGroup.rotation.z,
      this.isSleeping && this.partnerConnected ? -0.06 : 0,
      postureLerp,
    );

    const p2Rig = boat.partnerTwoRig;
    p2Rig.legsPivot.rotation.x = THREE.MathUtils.lerp(p2Rig.legsPivot.rotation.x, hipGoal, postureLerp);
    p2Rig.leftKneePivot.rotation.x = THREE.MathUtils.lerp(p2Rig.leftKneePivot.rotation.x, kneeGoal, postureLerp);
    p2Rig.rightKneePivot.rotation.x = THREE.MathUtils.lerp(p2Rig.rightKneePivot.rotation.x, kneeGoal, postureLerp);
    p2Rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(p2Rig.leftArmPivot.rotation.x, p2ArmGoal, postureLerp);
    p2Rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(p2Rig.rightArmPivot.rotation.x, p2ArmGoal, postureLerp);
    p2Rig.leftArmPivot.rotation.y = 0;
    p2Rig.rightArmPivot.rotation.y = 0;
    p2Rig.leftArmPivot.rotation.z = THREE.MathUtils.lerp(p2Rig.leftArmPivot.rotation.z, this.isSleeping ? -0.22 : 0, postureLerp);
    p2Rig.rightArmPivot.rotation.z = THREE.MathUtils.lerp(p2Rig.rightArmPivot.rotation.z, this.isSleeping ? 0.22 : 0, postureLerp);
    p2Rig.headGroup.rotation.y = THREE.MathUtils.lerp(
      p2Rig.headGroup.rotation.y,
      this.isSleeping ? 0.14 : 0,
      postureLerp,
    );
    p2Rig.headGroup.rotation.x = THREE.MathUtils.lerp(p2Rig.headGroup.rotation.x, this.isSleeping ? -0.06 : 0, postureLerp);
    p2Rig.headGroup.rotation.z = THREE.MathUtils.lerp(
      p2Rig.headGroup.rotation.z,
      this.isSleeping ? 0.06 : 0,
      postureLerp,
    );

    // Gentle amber sleeping berth bedside lamp (zero white blowout!) & soft silk curtain breeze
    const berth = boat.sleepingBerth;
    const targetBerthLight = this.isSleeping ? 0.95 : 0.52;
    berth.canopyLight.intensity = THREE.MathUtils.lerp(berth.canopyLight.intensity, targetBerthLight, postureLerp);
    berth.glowSprite.material.opacity = THREE.MathUtils.lerp(
      berth.glowSprite.material.opacity,
      this.isSleeping ? 0.38 : 0.24,
      postureLerp,
    );
    berth.curtains.forEach((curt, idx) => {
      const sign = idx === 0 ? -1 : 1;
      curt.rotation.z = sign * (0.06 + Math.sin(t * 1.2 + idx) * 0.03);
    });

    // Music lute resting cleanly on starboard wall shelf (y = 0.44), gentle hover only while playing
    const musicActive = this.musicTimer > 0;
    boat.musicRig.group.position.y = THREE.MathUtils.lerp(
      boat.musicRig.group.position.y,
      musicActive ? 0.54 + Math.sin(t * 3.4) * 0.035 : 0.44,
      postureLerp,
    );
    boat.musicRig.group.rotation.z = musicActive ? -0.24 + Math.sin(t * 2.8) * 0.07 : -0.24;
    boat.musicRig.glowSprite.material.opacity = THREE.MathUtils.lerp(
      boat.musicRig.glowSprite.material.opacity,
      musicActive ? 0.62 : 0,
      postureLerp,
    );

    // Wishing bell gentle sway
    boat.wishingBell.bellPivot.rotation.z =
      this.chimeTimer > 0
        ? Math.sin(t * 9.0) * (this.chimeTimer / 5.0) * 0.45
        : Math.sin(t * 1.5) * 0.03;

    // Rose petals swirling on water surface around boat
    boat.waterPetals.visible = this.petalsTimer > 0;
    if (boat.waterPetals.visible) {
      for (const wp of boat.waterPetalItems) {
        const ang = wp.angle + t * wp.speed;
        wp.mesh.position.set(
          this.boatState.x + Math.cos(ang) * wp.radius,
          0.042 + wp.yOffset + Math.sin(t * 2.1 + wp.angle) * 0.012,
          this.boatState.z + Math.sin(ang) * wp.radius,
        );
        wp.mesh.rotation.y = ang * 1.6;
      }
    }

    // Golden fish-feeding ripples just ahead of bow
    boat.feedRipples.visible = this.feedFishTimer > 0;
    if (boat.feedRipples.visible) {
      const sinH = Math.sin(this.boatState.heading);
      const cosH = Math.cos(this.boatState.heading);
      boat.feedRipples.position.set(
        this.boatState.x - sinH * 4.2,
        0.04,
        this.boatState.z - cosH * 4.2,
      );
      boat.feedRipples.children.forEach((ring, idx) => {
        const wave = ((t * 0.75 + idx * 0.2) % 1);
        ring.scale.setScalar(0.55 + wave * 1.45);
        ((ring as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = Math.sin(wave * Math.PI) * 0.7;
      });
    }

    // Galley cooking charcoal glow, pot simmer & rising steam puffs
    const cook = boat.cookingRig;
    const cookingActive = this.cookTimer > 0;
    const targetEmberIntensity = cookingActive ? 1.05 + Math.sin(t * 9.0) * 0.2 : 0.32;
    cook.emberLight.intensity = THREE.MathUtils.lerp(cook.emberLight.intensity, targetEmberIntensity, Math.min(1, dt * 4));
    (cook.emberMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = cookingActive
      ? 1.1 + Math.sin(t * 7.5) * 0.22
      : 0.38;
    cook.pot.rotation.z = cookingActive ? Math.sin(t * 14.0) * 0.02 : 0;
    cook.steamPuffs.forEach((sp, i) => {
      const mat = sp.material as THREE.SpriteMaterial;
      if (cookingActive) {
        const cycle = ((t * 0.55 + i * 0.2) % 1);
        sp.position.set(-0.11 + Math.sin(t * 2.2 + i) * 0.05, 0.72 + cycle * 0.65, -0.02 + Math.cos(t * 1.8 + i) * 0.04);
        sp.scale.setScalar(0.18 + cycle * 0.3);
        mat.opacity = Math.sin(cycle * Math.PI) * 0.44;
      } else {
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, 0, Math.min(1, dt * 3));
      }
    });

    const targetGlow = this.partnerConnected ? 0.5 : 0.4;
    boat.bowGlowSprite.material.opacity = THREE.MathUtils.lerp(
      boat.bowGlowSprite.material.opacity,
      targetGlow,
      0.08,
    );

    // Animate romantic heart/sparkle aura burst
    const hbMat = boat.heartBurst.material as THREE.PointsMaterial;
    const hbTargetOpacity = this.heartBurstTimer > 0 ? Math.min(0.88, this.heartBurstTimer * 0.45) : 0;
    hbMat.opacity = THREE.MathUtils.lerp(hbMat.opacity, hbTargetOpacity, Math.min(1, dt * 5));
    if (hbMat.opacity > 0.01) {
      const hbPos = boat.heartBurst.geometry.attributes.position as THREE.BufferAttribute;
      const hbArr = hbPos.array as Float32Array;
      const hbBase = boat.heartBaseOffsets;
      for (let i = 0; i < hbArr.length; i += 3) {
        const idx = i / 3;
        hbArr[i] = hbBase[i] + Math.sin(t * 1.3 + idx) * 0.14;
        hbArr[i + 1] = ((hbBase[i + 1] + t * 0.55) % 2.4) + 0.35;
        hbArr[i + 2] = hbBase[i + 2] + Math.cos(t * 1.1 + idx) * 0.14;
      }
      hbPos.needsUpdate = true;
    }

    // Animate fishing rod, floating bobber, dynamic catenary line, & visible baitFish approaching the hook
    const rig = boat.fishingRig;
    const bait = this.world.baitFish;
    if (rig.group.visible) {
      this.fishingStateElapsed += dt;
      if (this.fishingCastAnim > 0) {
        this.fishingCastAnim = Math.max(0, this.fishingCastAnim - dt * 2.2);
      }
      const biteDip = this.fishingState === 'bite' ? Math.sin(t * 22) * 0.14 : 0;
      rig.rodPivot.rotation.x = 0.42 - this.fishingCastAnim * 0.55 + biteDip;
      rig.rodPivot.rotation.z = -0.2 + Math.sin(t * 1.4) * 0.03;

      if (rig.bobber.visible) {
        this.bobberPulse = Math.max(0, this.bobberPulse - dt * 0.65);
        if (this.fishingState === 'bite') {
          this.bobberPulse = 0.7 + Math.abs(Math.sin(t * 10)) * 0.3;
        }
        const bobY = 0.03 + Math.sin(t * 2.8) * 0.03 - (this.fishingState === 'bite' ? 0.09 + Math.abs(Math.sin(t * 16)) * 0.08 : 0);
        _bobberPos.copy(this.bobberWorld);
        _bobberPos.y = bobY;
        rig.bobber.position.copy(_bobberPos);

        // Compute rod tip in world space (including hullScale 1.42x) & fill 12-segment catenary curve
        boat.root.updateMatrixWorld(true);
        _rodTipWorld.copy(rig.rodTipLocal).applyMatrix4(rig.rodPivot.matrixWorld);
        const lineAttr = rig.line.geometry.attributes.position as THREE.BufferAttribute;
        const lArr = lineAttr.array as Float32Array;
        const segs = 11;
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const sag = this.fishingState === 'bite' ? 0.08 : 0.45;
          lArr[i * 3] = THREE.MathUtils.lerp(_rodTipWorld.x, _bobberPos.x, u);
          lArr[i * 3 + 1] = THREE.MathUtils.lerp(_rodTipWorld.y, _bobberPos.y + 0.04, u) - Math.sin(u * Math.PI) * sag;
          lArr[i * 3 + 2] = THREE.MathUtils.lerp(_rodTipWorld.z, _bobberPos.z, u);
        }
        lineAttr.needsUpdate = true;
      }

      if (bait.group.visible) {
        if (this.fishingState === 'casting' || this.fishingState === 'waiting') {
          const approach = Math.min(1, this.fishingStateElapsed / 2.2);
          const orbitRad = (1 - approach) * 2.6 + 0.32;
          const ang = approach * 3.8 + t * 1.65;
          const nx = THREE.MathUtils.lerp(this.baitStartWorld.x, this.bobberWorld.x, approach) + Math.cos(ang) * orbitRad * 0.35;
          const nz = THREE.MathUtils.lerp(this.baitStartWorld.z, this.bobberWorld.z, approach) + Math.sin(ang) * orbitRad * 0.35;
          const ny = -0.82 + approach * 0.56 + Math.sin(t * 2.4) * 0.05;
          const prevX = bait.group.position.x;
          const prevZ = bait.group.position.z;
          bait.group.position.set(nx, ny, nz);
          bait.group.rotation.y = Math.atan2(-(nx - prevX), -(nz - prevZ));
          bait.group.rotation.x = 0.08;
          bait.tailPivot.rotation.y = Math.sin(t * 7.5) * 0.32;
        } else if (this.fishingState === 'bite') {
          const tug = Math.sin(t * 14.0) * 0.14;
          bait.group.position.set(
            this.bobberWorld.x + tug,
            -0.14 + Math.sin(t * 18.0) * 0.06,
            this.bobberWorld.z + Math.cos(t * 12.0) * 0.12,
          );
          bait.group.rotation.y += dt * 4.5;
          bait.group.rotation.x = -0.35;
          bait.tailPivot.rotation.y = Math.sin(t * 18.0) * 0.52;
        } else if (this.fishingState === 'caught') {
          const p = Math.min(1, this.fishingStateElapsed / 1.15);
          bait.group.position.set(
            THREE.MathUtils.lerp(this.bobberWorld.x, this.boatState.x, p),
            -0.1 + Math.sin(p * Math.PI) * 1.65,
            THREE.MathUtils.lerp(this.bobberWorld.z, this.boatState.z, p),
          );
          bait.group.rotation.x = -Math.sin(p * Math.PI) * 0.7;
          bait.tailPivot.rotation.y = Math.sin(t * 20.0) * 0.45;
          if (p >= 1) bait.group.visible = false;
        } else if (this.fishingState === 'missed') {
          const p = Math.min(1, this.fishingStateElapsed / 1.1);
          bait.group.position.set(
            THREE.MathUtils.lerp(this.bobberWorld.x, this.baitStartWorld.x, p),
            THREE.MathUtils.lerp(-0.2, -2.5, p),
            THREE.MathUtils.lerp(this.bobberWorld.z, this.baitStartWorld.z, p),
          );
          bait.group.rotation.x = 0.45;
          bait.tailPivot.rotation.y = Math.sin(t * 14.0) * 0.45;
          if (p >= 1) bait.group.visible = false;
        }
      }
    } else if (bait.group.visible) {
      bait.group.visible = false;
    }

    // Expanding wake rings behind moving boat
    boat.wakeSpawnTimer += dt;
    if (Math.abs(this.boatState.speed) > 0.6 && boat.wakeSpawnTimer > 0.35) {
      boat.wakeSpawnTimer = 0;
      const free = boat.wakeRings.find((r) => !r.active);
      if (free) {
        free.active = true;
        free.age = 0;
        free.mesh.visible = true;
        free.mesh.position.set(
          this.boatState.x + Math.sin(this.boatState.heading) * 1.6,
          0.035,
          this.boatState.z + Math.cos(this.boatState.heading) * 1.6,
        );
        free.mesh.scale.setScalar(0.55);
      }
    }
    for (const r of boat.wakeRings) {
      if (!r.active) continue;
      r.age += dt;
      const p = r.age / r.maxAge;
      if (p >= 1) {
        r.active = false;
        r.mesh.visible = false;
      } else {
        r.mesh.scale.setScalar(0.55 + p * 2.2);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.38;
      }
    }

    // Bobbing gates
    for (const g of this.world.gates) {
      g.group.position.y = 0.08 + Math.sin(t * 1.6 + g.def.x) * 0.06;
      if (g.completed) {
        g.glowSprite.material.opacity = THREE.MathUtils.lerp(g.glowSprite.material.opacity, 0.14, 0.05);
      }
    }

    // Ambient water & sky lanterns
    const allLanterns = this.world.ambientLanterns.concat(this.wishLanterns);
    for (const l of allLanterns) {
      if (l.rising) {
        l.group.position.y += l.riseSpeed * dt;
        l.group.position.x += Math.sin(t * 0.5 + l.phase) * 0.18 * dt + l.driftX * dt;
        l.group.position.z += l.driftZ * dt;
        if (l.group.position.y > 42 && this.world.ambientLanterns.includes(l)) {
          l.group.position.set(l.baseX, l.baseY * 0.4 + 4, l.baseZ);
        }
      } else {
        l.group.position.y = l.baseY + Math.sin(t * 1.3 + l.phase) * 0.06;
        l.group.rotation.y = Math.sin(t * 0.5 + l.phase) * 0.25;
      }
    }

    // Gentle firefly drift
    const posAttr = this.world.fireflies.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const base = this.world.fireflyBasePositions;
    for (let i = 0; i < arr.length; i += 3) {
      const idx = i / 3;
      arr[i] = base[i] + Math.sin(t * 0.45 + idx) * 1.4;
      arr[i + 1] = base[i + 1] + Math.sin(t * 0.72 + idx * 1.7) * 0.55;
      arr[i + 2] = base[i + 2] + Math.cos(t * 0.38 + idx * 0.9) * 1.3;
    }
    posAttr.needsUpdate = true;

    // Softly falling pink Sakura petals over Blossom Cove & Starting Bay
    const sakAttr = this.world.sakuraPetals.geometry.attributes.position as THREE.BufferAttribute;
    const sakArr = sakAttr.array as Float32Array;
    const sakBase = this.world.sakuraBasePositions;
    for (let i = 0; i < sakArr.length; i += 3) {
      const idx = i / 3;
      const cycleY = ((sakBase[i + 1] - t * (0.45 + (idx % 5) * 0.08)) % 16 + 16) % 16 + 0.4;
      sakArr[i] = sakBase[i] + Math.sin(t * 0.7 + idx) * 1.8;
      sakArr[i + 1] = cycleY;
      sakArr[i + 2] = sakBase[i + 2] + Math.cos(t * 0.55 + idx * 1.3) * 1.6;
    }
    sakAttr.needsUpdate = true;

    // Rotating golden lighthouse beam sweeping across the dusk horizon
    this.world.lighthouseBeam.rotation.y += dt * 0.42;

    // Slowly turning sunset windmill sails at Windmill Isle
    if (this.world.windmillSails) {
      this.world.windmillSails.rotation.z += dt * 0.42;
    }

    // Floating scenic check-in landmark beacons
    for (let i = 0; i < this.world.checkInBeacons.length; i++) {
      const b = this.world.checkInBeacons[i];
      b.ring.position.y = b.baseY + Math.sin(t * 1.45 + i * 0.9) * 0.18;
      b.ring.rotation.z = t * 0.38 + i;
      const visited = this.visitedCheckIns.has(b.spot.id);
      const pulse = visited ? 1.0 : 1.0 + Math.sin(t * 2.2 + i) * 0.06;
      b.ring.scale.setScalar(pulse);
    }

    // Billowing waterfall mist spray
    const wfAttr = this.world.waterfallMist.geometry.attributes.position as THREE.BufferAttribute;
    const wfArr = wfAttr.array as Float32Array;
    const wfBase = this.world.waterfallBasePositions;
    for (let i = 0; i < wfArr.length; i += 3) {
      const idx = i / 3;
      wfArr[i + 1] = ((wfBase[i + 1] + t * 1.15 + idx * 0.3) % 5.2) + 0.25;
      wfArr[i] = wfBase[i] + Math.sin(t * 0.6 + idx) * 1.2;
    }
    wfAttr.needsUpdate = true;

    // Soaring white cranes & egrets circling gracefully overhead
    for (const b of this.world.birds) {
      const ang = t * b.speed + b.phase;
      const bx = b.centerX + Math.cos(ang) * b.radius;
      const bz = b.centerZ + Math.sin(ang) * b.radius;
      b.group.position.set(bx, b.height + Math.sin(t * 0.8 + b.phase) * 1.2, bz);
      b.group.rotation.y = -ang + Math.PI / 2;
      const flap = Math.sin(t * 1.85 + b.phase * 2.0) * 0.32;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Gentle breeze sway across canopies & cascading willow curtains
    for (const c of this.world.swayFoliage) {
      c.obj.rotation.z = Math.sin(t * 0.85 + c.phase) * c.amp;
      c.obj.rotation.x = Math.cos(t * 0.62 + c.phase) * c.amp * 0.65;
    }

    // Graceful white swans gliding around the lotus pads
    for (const s of this.world.swans) {
      const ang = t * s.speed + s.phase;
      const sx = s.centerX + Math.cos(ang) * s.radius;
      const sz = s.centerZ + Math.sin(ang) * s.radius * 0.78;
      s.group.position.set(sx, 0.02 + Math.sin(t * 1.4 + s.phase) * 0.02, sz);
      s.group.rotation.y = -ang + Math.PI / 2;
      s.neck.rotation.x = Math.sin(t * 1.2 + s.phase) * 0.09;
    }

    // Colorful koi & lake fish swimming gracefully beneath the crystal-clear water
    const sinHBoat = Math.sin(this.boatState.heading);
    const cosHBoat = Math.cos(this.boatState.heading);
    const feedX = this.boatState.x - sinHBoat * 4.2;
    const feedZ = this.boatState.z - cosHBoat * 4.2;
    for (const f of this.world.swimmingFish) {
      const ang = t * f.speed + f.phase;
      const angNext = ang + 0.04;
      const fx = f.centerX + Math.cos(ang) * f.radiusX;
      const fz = f.centerZ + (f.figureEight ? Math.sin(ang * 2) * 0.55 : Math.sin(ang)) * f.radiusZ;
      const fxNext = f.centerX + Math.cos(angNext) * f.radiusX;
      const fzNext =
        f.centerZ + (f.figureEight ? Math.sin(angNext * 2) * 0.55 : Math.sin(angNext)) * f.radiusZ;

      let steerX = fx;
      let steerZ = fz;
      const dbx = fx - this.boatState.x;
      const dbz = fz - this.boatState.z;
      const dSq = dbx * dbx + dbz * dbz;
      if (dSq < 20.25 && dSq > 0.001) {
        const dist = Math.sqrt(dSq);
        const push = (4.5 - dist) * 0.65;
        steerX += (dbx / dist) * push;
        steerZ += (dbz / dist) * push;
      }

      if (this.feedFishTimer > 0) {
        const fdx = feedX - steerX;
        const fdz = feedZ - steerZ;
        const fdistSq = fdx * fdx + fdz * fdz;
        if (fdistSq < 900 && fdistSq > 1.2) {
          const pull = Math.min(0.65, 6.0 / Math.sqrt(fdistSq));
          steerX += fdx * pull;
          steerZ += fdz * pull;
        }
      }

      const fy = f.depth + Math.sin(t * 1.1 + f.phase) * 0.045;
      f.group.position.set(steerX, fy, steerZ);
      f.group.rotation.y = Math.atan2(-(fxNext - fx), -(fzNext - fz));
      f.tailPivot.rotation.y = Math.sin(t * (4.2 + f.speed * 4.0) + f.phase) * 0.34;
    }

    // Cozy Mandarin duck pairs paddling near reeds & coves
    for (const d of this.world.ducks) {
      const ang = t * d.speed + d.phase;
      const angNext = ang + 0.04;
      const dx = d.centerX + Math.cos(ang) * d.radius;
      const dz = d.centerZ + Math.sin(ang) * d.radius * 0.85;
      const dxNext = d.centerX + Math.cos(angNext) * d.radius;
      const dzNext = d.centerZ + Math.sin(angNext) * d.radius * 0.85;
      d.group.position.set(dx, 0.015 + Math.sin(t * 1.4 + d.phase) * 0.02, dz);
      d.group.rotation.y = Math.atan2(-(dxNext - dx), -(dzNext - dz));
      d.headGroup.rotation.x = Math.sin(t * 1.7 + d.phase) * 0.14;
    }

    // Pastel butterflies fluttering above lotus blooms & shoreline flowers
    for (const bf of this.world.butterflies) {
      const ang = t * bf.speed + bf.phase;
      const angNext = ang + 0.04;
      const bx = bf.centerX + Math.cos(ang) * bf.radius + Math.sin(ang * 2.3) * 0.35;
      const bz = bf.centerZ + Math.sin(ang * 1.5) * bf.radius * 0.85;
      const bxNext = bf.centerX + Math.cos(angNext) * bf.radius + Math.sin(angNext * 2.3) * 0.35;
      const bzNext = bf.centerZ + Math.sin(angNext * 1.5) * bf.radius * 0.85;
      const by = bf.baseY + Math.sin(t * 2.2 + bf.phase) * 0.28;
      bf.group.position.set(bx, by, bz);
      bf.group.rotation.y = Math.atan2(-(bxNext - bx), -(bzNext - bz));
      const flap = 0.2 + Math.sin(t * bf.flapSpeed + bf.phase) * 0.72;
      bf.leftWing.rotation.z = -flap;
      bf.rightWing.rotation.z = flap;
    }

    // Shimmering dragonflies skimming above lily pads & water reeds
    for (const df of this.world.dragonflies) {
      const ang = t * df.speed + df.phase;
      const angNext = ang + 0.04;
      const dx = df.centerX + Math.cos(ang) * df.radius;
      const dz = df.centerZ + Math.sin(ang * 2.0) * df.radius * 0.65;
      const dxNext = df.centerX + Math.cos(angNext) * df.radius;
      const dzNext = df.centerZ + Math.sin(angNext * 2.0) * df.radius * 0.65;
      df.group.position.set(dx, df.baseY + Math.sin(t * 3.1 + df.phase) * 0.08, dz);
      df.group.rotation.y = Math.atan2(-(dxNext - dx), -(dzNext - dz));
      const buzz = Math.sin(t * 26.0 + df.phase) * 0.28;
      df.wingPairA.rotation.z = buzz;
      df.wingPairB.rotation.z = -buzz * 0.85;
    }

    // Pond turtles sunning gently on waterside stones
    for (const tu of this.world.turtles) {
      tu.head.rotation.y = Math.sin(t * 0.65 + tu.phase) * 0.28;
      tu.head.rotation.x = Math.sin(t * 0.45 + tu.phase) * 0.12;
      tu.group.position.y = tu.baseY + Math.sin(t * 0.9 + tu.phase) * 0.008;
    }

    // 18 graceful composite koi & silver carp leaping gently above the glassy lake
    for (const f of this.world.leapingFish) {
      const u = ((t + f.phase) % f.cycle) / f.cycle;
      if (u < 0.22) {
        const p = u / 0.22;
        const arc = Math.sin(p * Math.PI);
        const dist = (p - 0.5) * f.jumpSpan;
        f.group.visible = true;
        f.group.position.set(
          f.baseX - Math.sin(f.heading) * dist,
          -0.18 + arc * f.jumpHeight,
          f.baseZ - Math.cos(f.heading) * dist,
        );
        f.group.rotation.y = f.heading;
        f.group.rotation.x = Math.cos(p * Math.PI) * 0.68;
        f.tailPivot.rotation.y = Math.sin(t * 11.0 + f.phase) * 0.36;
      } else {
        f.group.visible = false;
      }
    }

    // Shooting star meteors across upper sky during night or stargaze
    if (this.moodId === 'night' || this.stargazeTimer > 0) {
      this.shootingStarSpawnTimer -= dt;
      if (this.shootingStarSpawnTimer <= 0) {
        this.spawnShootingStar();
        this.shootingStarSpawnTimer = this.stargazeTimer > 0 ? 1.15 : 4.2 + Math.random() * 3.5;
      }
    }
    for (const s of this.world.shootingStars) {
      if (!s.active) continue;
      s.age += dt;
      const p = s.age / s.duration;
      if (p >= 1) {
        s.active = false;
        s.line.visible = false;
      } else {
        s.line.position.addScaledVector(s.vel, dt);
        (s.line.material as THREE.LineBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.92;
      }
    }

    // Celebratory romantic sky fireworks bursts
    for (const fw of this.world.fireworks) {
      if (!fw.active) continue;
      fw.age += dt;
      const p = fw.age / fw.duration;
      if (p >= 1) {
        fw.active = false;
        fw.points.visible = false;
      } else {
        const posAttr = fw.points.geometry.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < arr.length; i += 3) {
          fw.velocities[i + 1] -= 5.2 * dt;
          fw.velocities[i] *= 1 - dt * 0.8;
          fw.velocities[i + 2] *= 1 - dt * 0.8;
          arr[i] += fw.velocities[i] * dt;
          arr[i + 1] += fw.velocities[i + 1] * dt;
          arr[i + 2] += fw.velocities[i + 2] * dt;
        }
        posAttr.needsUpdate = true;
        (fw.points.material as THREE.PointsMaterial).opacity = Math.max(0, (1 - p) * 0.96);
      }
    }

    // Smoothly blend bioluminescence sea shader uniform
    this.bioluminescenceCurrent = THREE.MathUtils.lerp(
      this.bioluminescenceCurrent,
      this.bioluminescenceGoal,
      Math.min(1, dt * 2.4),
    );
    this.water.setBioluminescence(this.bioluminescenceCurrent);

    // Chibi Micro-Expressions (natural blink, yawn, stretch, blush)
    this.blinkTimer -= dt;
    if (this.blinkTimer <= -0.13) {
      this.blinkTimer = 2.6 + Math.random() * 2.4;
    }
    const blinking = this.blinkTimer <= 0;
    if (this.yawnTimer > 0) this.yawnTimer = Math.max(0, this.yawnTimer - dt);
    if (this.stretchTimer > 0) this.stretchTimer = Math.max(0, this.stretchTimer - dt);
    if (this.blushTimer > 0) this.blushTimer = Math.max(0, this.blushTimer - dt);

    const activeRigList = [boat.partnerOneRig, boat.partnerTwoRig, this.world.roamAvatarRig];
    const blushActive = this.blushTimer > 0 || this.holdHandsTimer > 0 || this.isSleeping;
    for (const cr of activeRigList) {
      cr.eyelidLeft.visible = blinking || this.isSleeping;
      cr.eyelidRight.visible = blinking || this.isSleeping;
      cr.mouthMesh.visible = this.yawnTimer > 0;
      (cr.blushLeft.material as THREE.MeshBasicMaterial).opacity = blushActive ? 0.56 : 0.22;
      (cr.blushRight.material as THREE.MeshBasicMaterial).opacity = blushActive ? 0.56 : 0.22;
      if (this.stretchTimer > 0) {
        cr.leftArmPivot.rotation.x = -2.2 + Math.sin(t * 4) * 0.12;
        cr.rightArmPivot.rotation.x = -2.2 + Math.sin(t * 4) * 0.12;
      }
    }

    // Free-roaming chibi character animation (land walking, shallow wading, treading water, doggy-paddle/breaststroke swimming, diving)
    const roam = this.world.roamAvatarRig;
    const inSurfaceWater = this.traversalMode === 'swim' || (this.traversalMode === 'land' && Boolean(this.playerState.wading));
    if (this.traversalMode !== 'boat') {
      roam.group.visible = true;
      roam.group.rotation.y = this.playerState.heading;
      const moveRatio = Math.min(1, this.playerState.speed / 4.2);

      const poseAlpha = Math.min(1, dt * 8.5);
      // Hide ONLY local player's head in first-person POV so camera never clips inside hair while keeping arms/torso/legs visible!
      roam.headGroup.visible = this.cameraMode !== 'firstPerson';
      if (this.seatedProp) {
        // Physical world seating locked to bench plank or swaying swing seat!
        if (this.seatedProp.kind === 'bench' && this.seatedProp.bench) {
          const b = this.seatedProp.bench;
          roam.group.position.set(b.group.position.x, b.seatY, b.group.position.z);
          roam.group.rotation.set(0, b.group.rotation.y + Math.PI, Math.sin(t * 0.85) * 0.015);
          this.playerState.x = b.group.position.x;
          this.playerState.y = b.seatY;
          this.playerState.z = b.group.position.z;
          this.playerState.heading = b.group.rotation.y + Math.PI;
        } else if (this.seatedProp.kind === 'swing' && this.seatedProp.swing) {
          const sw = this.seatedProp.swing;
          sw.pivot.updateWorldMatrix(true, true);
          sw.seat.getWorldPosition(_seatWorldScratch);
          sw.seat.getWorldQuaternion(_seatQuatScratch);
          _seatEulerScratch.setFromQuaternion(_seatQuatScratch, 'YXZ');
          roam.group.position.set(_seatWorldScratch.x, _seatWorldScratch.y + 0.05, _seatWorldScratch.z);
          roam.group.rotation.set(sw.pivot.rotation.x * 0.35, _seatEulerScratch.y, 0);
          this.playerState.x = _seatWorldScratch.x;
          this.playerState.y = _seatWorldScratch.y + 0.05;
          this.playerState.z = _seatWorldScratch.z;
          this.playerState.heading = _seatEulerScratch.y;
        }
        roam.headGroup.rotation.x = THREE.MathUtils.lerp(roam.headGroup.rotation.x, 0.04, poseAlpha);
        roam.legsPivot.rotation.x = THREE.MathUtils.lerp(roam.legsPivot.rotation.x, 0, poseAlpha);
        roam.leftKneePivot.rotation.x = THREE.MathUtils.lerp(roam.leftKneePivot.rotation.x, -Math.PI / 2 + 0.14, poseAlpha);
        roam.rightKneePivot.rotation.x = THREE.MathUtils.lerp(roam.rightKneePivot.rotation.x, -Math.PI / 2 + 0.14, poseAlpha);
        roam.leftArmPivot.rotation.x = THREE.MathUtils.lerp(roam.leftArmPivot.rotation.x, this.seatedProp.kind === 'swing' ? 0.55 : 0.22, poseAlpha);
        roam.rightArmPivot.rotation.x = THREE.MathUtils.lerp(roam.rightArmPivot.rotation.x, this.seatedProp.kind === 'swing' ? 0.55 : 0.22, poseAlpha);
        roam.leftArmPivot.rotation.y = 0;
        roam.rightArmPivot.rotation.y = 0;
        roam.leftArmPivot.rotation.z = this.seatedProp.kind === 'swing' ? -0.18 : 0.06;
        roam.rightArmPivot.rotation.z = this.seatedProp.kind === 'swing' ? 0.18 : -0.06;
      } else if (this.traversalMode === 'land') {
        const stride = Math.sin(t * (this.playerState.wading ? 7.8 : 10.5)) * (this.playerState.wading ? 0.42 : 0.55) * moveRatio;
        roam.group.position.set(this.playerState.x, this.playerState.y + CHIBI_STANDING_FOOT_OFFSET, this.playerState.z);
        roam.group.rotation.x = THREE.MathUtils.lerp(roam.group.rotation.x, 0, poseAlpha);
        roam.group.rotation.z = THREE.MathUtils.lerp(roam.group.rotation.z, 0, poseAlpha);
        roam.headGroup.rotation.x = THREE.MathUtils.lerp(roam.headGroup.rotation.x, 0, poseAlpha);
        roam.legsPivot.rotation.x = THREE.MathUtils.lerp(roam.legsPivot.rotation.x, -Math.PI / 2 + 0.05, poseAlpha);
        roam.leftKneePivot.rotation.x = stride;
        roam.rightKneePivot.rotation.x = -stride;
        roam.leftArmPivot.rotation.x = stride * 0.55;
        roam.leftArmPivot.rotation.y = 0;
        roam.rightArmPivot.rotation.x = -stride * 0.55;
        roam.rightArmPivot.rotation.y = 0;
        roam.leftArmPivot.rotation.z = this.playerState.wading ? -0.32 : 0;
        roam.rightArmPivot.rotation.z = this.playerState.wading ? 0.32 : 0;
      } else if (this.traversalMode === 'swim' && this.playerState.speed <= 0.25) {
        const pose = evaluateBreaststrokePose('tread', t, this.playerState.speed);
        roam.group.position.set(this.playerState.x, pose.bodyYOffset, this.playerState.z);
        roam.group.rotation.x = THREE.MathUtils.lerp(roam.group.rotation.x, pose.bodyPitchX, poseAlpha);
        roam.group.rotation.z = THREE.MathUtils.lerp(roam.group.rotation.z, pose.bodyRollZ, poseAlpha);
        roam.headGroup.rotation.x = THREE.MathUtils.lerp(roam.headGroup.rotation.x, pose.headPitchX, poseAlpha);
        roam.legsPivot.rotation.x = THREE.MathUtils.lerp(roam.legsPivot.rotation.x, pose.hipPitchX, poseAlpha);
        roam.leftKneePivot.rotation.x = THREE.MathUtils.lerp(roam.leftKneePivot.rotation.x, pose.leftKneeX, poseAlpha);
        roam.rightKneePivot.rotation.x = THREE.MathUtils.lerp(roam.rightKneePivot.rotation.x, pose.rightKneeX, poseAlpha);
        roam.leftArmPivot.rotation.x = THREE.MathUtils.lerp(roam.leftArmPivot.rotation.x, pose.leftArmX, poseAlpha);
        roam.rightArmPivot.rotation.x = THREE.MathUtils.lerp(roam.rightArmPivot.rotation.x, pose.rightArmX, poseAlpha);
        roam.leftArmPivot.rotation.y = THREE.MathUtils.lerp(roam.leftArmPivot.rotation.y, pose.leftArmY, poseAlpha);
        roam.rightArmPivot.rotation.y = THREE.MathUtils.lerp(roam.rightArmPivot.rotation.y, pose.rightArmY, poseAlpha);
        roam.leftArmPivot.rotation.z = THREE.MathUtils.lerp(roam.leftArmPivot.rotation.z, pose.leftArmZ, poseAlpha);
        roam.rightArmPivot.rotation.z = THREE.MathUtils.lerp(roam.rightArmPivot.rotation.z, pose.rightArmZ, poseAlpha);
      } else if (this.traversalMode === 'swim') {
        const pose = evaluateBreaststrokePose('swim', t, this.playerState.speed);
        roam.group.position.set(this.playerState.x, pose.bodyYOffset, this.playerState.z);
        roam.group.rotation.x = THREE.MathUtils.lerp(roam.group.rotation.x, pose.bodyPitchX, poseAlpha);
        roam.group.rotation.z = THREE.MathUtils.lerp(roam.group.rotation.z, pose.bodyRollZ, poseAlpha);
        roam.headGroup.rotation.x = THREE.MathUtils.lerp(roam.headGroup.rotation.x, pose.headPitchX, poseAlpha);
        roam.legsPivot.rotation.x = THREE.MathUtils.lerp(roam.legsPivot.rotation.x, pose.hipPitchX, poseAlpha);
        roam.leftKneePivot.rotation.x = THREE.MathUtils.lerp(roam.leftKneePivot.rotation.x, pose.leftKneeX, poseAlpha);
        roam.rightKneePivot.rotation.x = THREE.MathUtils.lerp(roam.rightKneePivot.rotation.x, pose.rightKneeX, poseAlpha);
        roam.leftArmPivot.rotation.x = THREE.MathUtils.lerp(roam.leftArmPivot.rotation.x, pose.leftArmX, poseAlpha);
        roam.rightArmPivot.rotation.x = THREE.MathUtils.lerp(roam.rightArmPivot.rotation.x, pose.rightArmX, poseAlpha);
        roam.leftArmPivot.rotation.y = THREE.MathUtils.lerp(roam.leftArmPivot.rotation.y, pose.leftArmY, poseAlpha);
        roam.rightArmPivot.rotation.y = THREE.MathUtils.lerp(roam.rightArmPivot.rotation.y, pose.rightArmY, poseAlpha);
        roam.leftArmPivot.rotation.z = THREE.MathUtils.lerp(roam.leftArmPivot.rotation.z, pose.leftArmZ, poseAlpha);
        roam.rightArmPivot.rotation.z = THREE.MathUtils.lerp(roam.rightArmPivot.rotation.z, pose.rightArmZ, poseAlpha);
      } else {
        const pose = evaluateBreaststrokePose('dive', t, this.playerState.speed);
        roam.group.position.set(this.playerState.x, this.playerState.y, this.playerState.z);
        roam.group.rotation.x = THREE.MathUtils.lerp(roam.group.rotation.x, pose.bodyPitchX, poseAlpha);
        roam.group.rotation.z = THREE.MathUtils.lerp(roam.group.rotation.z, pose.bodyRollZ, poseAlpha);
        roam.headGroup.rotation.x = THREE.MathUtils.lerp(roam.headGroup.rotation.x, pose.headPitchX, poseAlpha);
        roam.legsPivot.rotation.x = THREE.MathUtils.lerp(roam.legsPivot.rotation.x, pose.hipPitchX, poseAlpha);
        roam.leftKneePivot.rotation.x = THREE.MathUtils.lerp(roam.leftKneePivot.rotation.x, pose.leftKneeX, poseAlpha);
        roam.rightKneePivot.rotation.x = THREE.MathUtils.lerp(roam.rightKneePivot.rotation.x, pose.rightKneeX, poseAlpha);
        roam.leftArmPivot.rotation.x = THREE.MathUtils.lerp(roam.leftArmPivot.rotation.x, pose.leftArmX, poseAlpha);
        roam.rightArmPivot.rotation.x = THREE.MathUtils.lerp(roam.rightArmPivot.rotation.x, pose.rightArmX, poseAlpha);
        roam.leftArmPivot.rotation.y = THREE.MathUtils.lerp(roam.leftArmPivot.rotation.y, pose.leftArmY, poseAlpha);
        roam.rightArmPivot.rotation.y = THREE.MathUtils.lerp(roam.rightArmPivot.rotation.y, pose.rightArmY, poseAlpha);
        roam.leftArmPivot.rotation.z = THREE.MathUtils.lerp(roam.leftArmPivot.rotation.z, pose.leftArmZ, poseAlpha);
        roam.rightArmPivot.rotation.z = THREE.MathUtils.lerp(roam.rightArmPivot.rotation.z, pose.rightArmZ, poseAlpha);
      }
    } else {
      roam.headGroup.visible = true;
      roam.group.visible = false;
    }

    // Surface ripple rings & foam droplets synced with breaststroke propulsion pulse
    const swimPulse =
      this.traversalMode === 'swim'
        ? evaluateBreaststrokePose(this.playerState.speed <= 0.25 ? 'tread' : 'swim', t, this.playerState.speed).strokePulse
        : 0.25;
    this.world.swimRipples.forEach((ring, idx) => {
      if (inSurfaceWater) {
        const cycle = (t * (0.62 + swimPulse * 0.14) + idx / this.world.swimRipples.length) % 1;
        ring.visible = true;
        ring.position.set(this.playerState.x, 0.03, this.playerState.z);
        const maxScale = (this.playerState.speed > 0.25 ? 1.55 : 1.15) + swimPulse * 0.35;
        ring.scale.setScalar(0.55 + cycle * maxScale);
        (ring.material as THREE.MeshBasicMaterial).opacity =
          Math.sin(cycle * Math.PI) * (this.playerState.speed > 0.25 ? 0.26 + swimPulse * 0.18 : 0.2);
      } else {
        ring.visible = false;
      }
    });
    this.world.swimFoam.visible = inSurfaceWater && this.playerState.speed > 0.25;
    if (this.world.swimFoam.visible) {
      const fAttr = this.world.swimFoam.geometry.attributes.position as THREE.BufferAttribute;
      const farr = fAttr.array as Float32Array;
      for (let i = 0; i < farr.length; i += 3) {
        const idx = i / 3;
        const cycle = (t * 1.45 + idx * 0.13) % 1;
        const spread = 0.28 + cycle * (0.48 + swimPulse * 0.32);
        farr[i] = this.playerState.x + Math.sin(idx * 2.1 + t * 3) * spread;
        farr[i + 1] = 0.03 + Math.sin(cycle * Math.PI) * (0.07 + swimPulse * 0.06);
        farr[i + 2] = this.playerState.z + Math.cos(idx * 2.3 + t * 2.8) * spread;
      }
      fAttr.needsUpdate = true;
    }

    // Heart-formation dove flock gliding gracefully across the sunset sky
    const hb = this.world.heartBirds;
    hb.group.position.set(
      Math.sin(t * 0.09) * 58,
      26 + Math.sin(t * 0.45) * 2.6,
      -42 + Math.cos(t * 0.07) * 22,
    );
    hb.group.rotation.y = Math.cos(t * 0.09) * 0.35;
    for (let i = 0; i < hb.wings.length; i += 2) {
      const flap = Math.sin(t * 5.8 + i * 0.25) * 0.42;
      hb.wings[i].rotation.z = flap;
      hb.wings[i + 1].rotation.z = -flap;
    }

    // Underwater dive oxygen bubbles
    this.world.diveBubbles.visible = this.traversalMode === 'dive';
    if (this.world.diveBubbles.visible) {
      const bAttr = this.world.diveBubbles.geometry.attributes.position as THREE.BufferAttribute;
      const arr = bAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const idx = i / 3;
        const cycle = (t * 0.65 + idx * 0.07) % 1;
        arr[i] = this.playerState.x + Math.sin(t * 2.5 + idx) * 0.45;
        arr[i + 1] = this.playerState.y + 0.25 + cycle * 2.4;
        arr[i + 2] = this.playerState.z + Math.cos(t * 2.2 + idx) * 0.45;
      }
      bAttr.needsUpdate = true;
    }

    // Animate 30 Interactive Love Creatures (land hops, underwater/water swims, sky flights, companion follow & heart burst)
    const activeTargetX = this.traversalMode === 'boat' ? this.boatState.x : this.playerState.x;
    const activeTargetZ = this.traversalMode === 'boat' ? this.boatState.z : this.playerState.z;
    for (const cr of this.world.loveCreatures) {
      if (cr.animTimer > 0) {
        cr.animTimer = Math.max(0, cr.animTimer - dt);
      }
      const isCompanion = this.companionCreatureId === cr.def.id;
      const reacting = cr.animTimer > 0;
      if (cr.animReaction === 'love' && reacting) {
        cr.heartSprite.visible = true;
        cr.heartSprite.position.y = 0.95 + (1 - cr.animTimer / 3.2) * 0.9;
        (cr.heartSprite.material as THREE.SpriteMaterial).opacity = Math.min(1, cr.animTimer);
      } else {
        (cr.heartSprite.material as THREE.SpriteMaterial).opacity = 0;
      }

      if (isCompanion) {
        const goalX = activeTargetX + Math.cos(t * 0.9 + cr.phase) * 3.1;
        const goalZ = activeTargetZ + Math.sin(t * 0.9 + cr.phase) * 3.1;
        const goalY = cr.def.habitat === 'sky' ? 2.4 + Math.sin(t * 2.2) * 0.35 : 0.25 + Math.abs(Math.sin(t * 3.2)) * 0.28;
        cr.group.position.x = THREE.MathUtils.lerp(cr.group.position.x, goalX, Math.min(1, dt * 2.2));
        cr.group.position.z = THREE.MathUtils.lerp(cr.group.position.z, goalZ, Math.min(1, dt * 2.2));
        cr.group.position.y = THREE.MathUtils.lerp(cr.group.position.y, goalY, Math.min(1, dt * 3.0));
        cr.group.rotation.y = Math.atan2(-(goalX - cr.group.position.x), -(goalZ - cr.group.position.z));
      } else if (cr.def.habitat === 'land') {
        const hop = reacting ? Math.abs(Math.sin(t * 8.5)) * 0.42 : Math.abs(Math.sin(t * 2.0 + cr.phase)) * 0.08;
        cr.group.position.set(cr.def.x, cr.baseY + hop, cr.def.z);
        cr.bodyPivot.rotation.y = reacting ? t * 4.5 : Math.sin(t * 0.7 + cr.phase) * 0.4;
      } else if (cr.def.habitat === 'water') {
        const orbAng = t * 0.36 + cr.phase;
        const orbR = 3.2;
        const nx = cr.def.x + Math.cos(orbAng) * orbR;
        const nz = cr.def.z + Math.sin(orbAng) * orbR;
        cr.group.position.set(nx, cr.def.y + Math.sin(t * 1.8 + cr.phase) * 0.12 + (reacting ? 0.35 : 0), nz);
        cr.group.rotation.y = -orbAng;
      } else {
        const flyAng = t * 0.55 + cr.phase;
        const flyR = 4.5;
        cr.group.position.set(
          cr.def.x + Math.cos(flyAng) * flyR,
          cr.def.y + Math.sin(t * 2.1 + cr.phase) * 0.55,
          cr.def.z + Math.sin(flyAng) * flyR,
        );
        cr.group.rotation.y = -flyAng;
      }
      if (cr.wingLeft && cr.wingRight) {
        const flap = Math.sin(t * 11.5 + cr.phase) * 0.52;
        cr.wingLeft.rotation.z = flap;
        cr.wingRight.rotation.z = -flap;
      }
      if (cr.tailPivot) {
        cr.tailPivot.rotation.y = Math.sin(t * 6.5 + cr.phase) * 0.32;
      }
    }

    // Animate 5 Living NPCs
    for (const npc of this.world.npcs) {
      if (npc.waveTimer > 0) {
        npc.waveTimer = Math.max(0, npc.waveTimer - dt);
        npc.rightArm.rotation.x = -2.2 + Math.sin(t * 9.0) * 0.35;
      } else {
        npc.rightArm.rotation.x = Math.sin(t * 1.4 + npc.def.x) * 0.08;
      }
      npc.indicatorRing.position.y = 1.65 + Math.sin(t * 2.4 + npc.def.x) * 0.08;
      npc.indicatorRing.rotation.z = t * 0.9;
    }

    // Animate interactive garden swings (gentle breeze sway + energetic click boost)
    for (const sw of this.world.swings) {
      if (sw.boostTimer > 0) {
        sw.boostTimer = Math.max(0, sw.boostTimer - dt);
      }
      const boostAmp = sw.boostTimer > 0 ? Math.min(1, sw.boostTimer / 2.2) * 0.42 : 0;
      const amp = 0.09 + boostAmp;
      const freq = sw.boostTimer > 0 ? 2.55 : 1.35;
      sw.pivot.rotation.x = Math.sin(t * freq + sw.phase) * amp;
    }

    // Animate glowing uncollected collectibles
    for (const col of this.world.collectibles) {
      if (col.collected) continue;
      col.group.position.y = col.baseY + Math.sin(t * 2.3 + col.phase) * 0.14;
      col.group.rotation.y = t * 1.45 + col.phase;
    }

    // Gentle lake bobbing on moored shoreline rowboats
    for (const mb of this.world.shoreBoats) {
      mb.group.position.y = 0.02 + Math.sin(t * 1.15 + mb.phase) * 0.035;
      mb.group.rotation.z = Math.sin(t * 0.85 + mb.phase) * 0.04;
      mb.group.rotation.x = Math.cos(t * 0.72 + mb.phase) * 0.025;
    }

    // Advance pooled splash droplets (gravity arc back into lake water)
    const sp = this.world.splashParticles;
    const spAttr = sp.points.geometry.attributes.position as THREE.BufferAttribute;
    const spArr = spAttr.array as Float32Array;
    let spDirty = false;
    for (let i = 0; i < sp.ages.length; i++) {
      if (sp.ages[i] >= sp.maxAge) continue;
      sp.ages[i] += dt;
      spDirty = true;
      if (sp.ages[i] >= sp.maxAge) {
        spArr[i * 3 + 1] = -50;
      } else {
        sp.velocities[i * 3 + 1] -= 7.8 * dt;
        spArr[i * 3] += sp.velocities[i * 3] * dt;
        spArr[i * 3 + 1] += sp.velocities[i * 3 + 1] * dt;
        spArr[i * 3 + 2] += sp.velocities[i * 3 + 2] * dt;
      }
    }
    if (spDirty) spAttr.needsUpdate = true;

    // Throttled UE5 center-reticle / proximity interact scanner (~12Hz)
    this.interactScanTimer += dt;
    if (this.interactScanTimer >= 0.085 && this.mode === 'playing') {
      this.interactScanTimer = 0;
      this.updateInteractTarget();
    }

    // Throttled HUD compass + smart context telemetry (~8Hz)
    this.uiPosTimer += dt;
    if (this.uiPosTimer >= 0.12 && this.mode === 'playing') {
      this.uiPosTimer = 0;
      const activeX = this.traversalMode === 'boat' ? this.boatState.x : this.playerState.x;
      const activeY = this.traversalMode === 'boat' ? 0.4 : this.playerState.y;
      const activeZ = this.traversalMode === 'boat' ? this.boatState.z : this.playerState.z;
      const activeHeading = this.traversalMode === 'boat' ? this.boatState.heading : this.playerState.heading;
      this.callbacksRef.current.onPositionUpdate?.({
        x: activeX,
        z: activeZ,
        heading: activeHeading,
      });
      const ctxAction = computeSmartContextAction({
        mode: this.traversalMode,
        playerX: activeX,
        playerY: activeY,
        playerZ: activeZ,
        boatX: this.boatState.x,
        boatZ: this.boatState.z,
        visitedCheckIns: Array.from(this.visitedCheckIns),
      });
      this.callbacksRef.current.onContextUpdate?.(ctxAction, { x: activeX, y: activeY, z: activeZ });
      const nearReg = getNearestRegion(activeX, activeZ);
      if (nearReg.id !== this.currentRegionId) {
        this.currentRegionId = nearReg.id;
        this.audio.setRegion(nearReg.id);
      }
    }

    this.sky.update(t);
    this.lakebed.update(t, this.boatState.x, this.boatState.z);
    this.water.update(
      t,
      this.boatState.x,
      this.boatState.z,
      this.boatState.speed,
      this.bobberWorld.x,
      this.bobberWorld.z,
      boat.fishingRig.bobber.visible ? Math.max(this.bobberPulse, 0.25) : 0,
    );
  }

  private updateCamera(dt: number): void {
    const t = this.elapsed;
    const orbitLerp = 1 - Math.exp(-9.5 * dt);
    this.orbitYaw = THREE.MathUtils.lerp(this.orbitYaw, this.orbitYawGoal, orbitLerp);
    this.orbitPitch = THREE.MathUtils.lerp(this.orbitPitch, this.orbitPitchGoal, orbitLerp);
    this.orbitZoom = THREE.MathUtils.lerp(this.orbitZoom, this.orbitZoomGoal, orbitLerp);

    let camAlpha = 1 - Math.exp(-4.2 * dt);

    if (this.mode === 'title') {
      // Serene golden-hour framing: calm sky upper-left, boat lower-right, arch bridge dead-center-right
      _camGoal.set(
        -7.8 + Math.sin(t * 0.16) * 1.6,
        4.1 + Math.sin(t * 0.22) * 0.25,
        24.2 + Math.cos(t * 0.14) * 1.2,
      );
      _lookGoal.set(1.6, 3.1, -14);
    } else {
      const targetX = this.traversalMode === 'boat' ? this.boatState.x : this.playerState.x;
      const targetY = this.traversalMode === 'boat' ? 0.0 : this.playerState.y;
      const targetZ = this.traversalMode === 'boat' ? this.boatState.z : this.playerState.z;
      const h = this.traversalMode === 'boat' ? this.boatState.heading : this.roamCamYaw;
      const sinH = Math.sin(h);
      const cosH = Math.cos(h);

      // Only hide local player head inside boat when looking from character's eyes (awake)
      this.world.boat.partnerOneRig.headGroup.visible = !(
        this.cameraMode === 'firstPerson' &&
        this.traversalMode === 'boat' &&
        !this.isSleeping
      );

      if (this.stargazeTimer > 0 && this.traversalMode === 'boat') {
        _camGoal.set(targetX + sinH * 8.2, 2.35, targetZ + cosH * 8.2);
        _lookGoal.set(targetX - sinH * 14.0, 9.8, targetZ - cosH * 14.0);
      } else if (this.isSleeping && this.traversalMode === 'boat') {
        const yaw = h + 0.55 + this.orbitYaw;
        const dist = 5.4 * this.orbitZoom;
        const sx = targetX + sinH * 1.95;
        const sz = targetZ + cosH * 1.95;
        _camGoal.set(
          sx + Math.sin(yaw) * dist,
          Math.max(1.25, 2.2 + Math.sin(this.orbitPitch) * dist),
          sz + Math.cos(yaw) * dist,
        );
        _lookGoal.set(sx, 1.05, sz);
      } else if (this.cameraMode === 'firstPerson') {
        // Character-origin POV looking gently DOWN at what you are doing (arms swimming, oars rowing, pot simmering, feet wading!)
        const isBoat = this.traversalMode === 'boat';
        const isSwim = this.traversalMode === 'swim';
        const isDive = this.traversalMode === 'dive';
        const isSeatedProp = this.seatedProp !== null;
        const seatShiftX = isBoat && this.partnerConnected ? -BOAT_METRICS.pillowOffsetX : 0.0;
        const fwdOffset = isBoat ? 0.22 : isSwim ? 0.42 : isDive ? 0.28 : isSeatedProp ? 0.1 : 0.08;
        const eyeX = targetX + cosH * seatShiftX - sinH * fwdOffset;
        const eyeZ = targetZ - sinH * seatShiftX - cosH * fwdOffset;
        const strideBob =
          this.traversalMode === 'land' && !isSeatedProp && this.playerState.speed > 0.3
            ? Math.abs(Math.sin(t * 10.5)) * 0.032 * Math.min(1, this.playerState.speed / 4.0)
            : 0;
        const rowBob =
          isBoat && (this.oarAmpLeft > 0.1 || this.oarAmpRight > 0.1)
            ? Math.sin(this.boatState.leftOarPhase) * 0.018 * Math.max(this.oarAmpLeft, this.oarAmpRight)
            : 0;
        const eyeY = isBoat
          ? 1.66 + Math.sin(t * 1.35) * 0.02 + rowBob
          : isSwim
            ? 0.34 + Math.sin(t * 2.4) * 0.016
            : isDive
              ? targetY + 0.32
              : isSeatedProp
                ? targetY + 0.68 + Math.sin(t * 1.2) * 0.012
                : targetY + 1.08 + Math.sin(t * 1.6) * 0.018 + strideBob;

        const baseDownPitch = isSwim ? -0.52 : isDive ? -0.44 : isBoat ? -0.34 : isSeatedProp ? -0.14 : -0.4;
        const lookYaw = h + this.orbitYaw;
        const lookPitch = THREE.MathUtils.clamp(baseDownPitch + this.orbitPitch, -1.16, 0.65);
        const cosP = Math.cos(lookPitch);
        _camGoal.set(eyeX, eyeY, eyeZ);
        _lookGoal.set(
          eyeX - Math.sin(lookYaw) * cosP * 8.0,
          eyeY + Math.sin(lookPitch) * 8.0,
          eyeZ - Math.cos(lookYaw) * cosP * 8.0,
        );
        camAlpha = 1 - Math.exp(-15.0 * dt);
      } else {
        let baseDist = this.traversalMode === 'boat' ? 10.2 : this.traversalMode === 'swim' ? 4.2 : 5.0;
        let baseElev = this.traversalMode === 'swim' ? 0.46 : 0.38;
        let baseYawOffset = 0;
        let forwardLook = this.traversalMode === 'boat' ? 2.6 : 0.9;
        let focusY = targetY + (this.traversalMode === 'boat' ? 1.38 : this.traversalMode === 'swim' ? 0.08 : 0.65);

        if (this.cameraMode === 'romantic') {
          baseDist = this.traversalMode === 'boat' ? 6.6 : 3.8;
          baseElev = 0.28;
          baseYawOffset = 0.36;
          forwardLook = 1.0;
          focusY = targetY + (this.traversalMode === 'swim' ? 0.08 : 1.05);
        } else if (this.cameraMode === 'aerial') {
          baseDist = 20.5;
          baseElev = 0.68;
          baseYawOffset = 0;
          forwardLook = 1.2;
          focusY = targetY + 0.85;
        }

        const totalYaw = h + baseYawOffset + this.orbitYaw;
        const totalPitch = THREE.MathUtils.clamp(baseElev + this.orbitPitch, -0.18, 1.22);
        const dist = baseDist * this.orbitZoom;

        const horiz = Math.cos(totalPitch) * dist;
        const desiredCamY = targetY + (this.traversalMode === 'dive' ? 0.55 : 1.05) + Math.sin(totalPitch) * dist;
        const minYFloor = this.traversalMode === 'dive' ? -4.5 : 0.75;
        const camY = clampCameraSafeY(
          targetX + Math.sin(totalYaw) * horiz,
          targetZ + Math.cos(totalYaw) * horiz,
          Math.max(minYFloor, desiredCamY),
          0.55,
        );
        _camGoal.set(
          targetX + Math.sin(totalYaw) * horiz,
          camY,
          targetZ + Math.cos(totalYaw) * horiz,
        );

        const orbitWeight = THREE.MathUtils.clamp(
          1 - (Math.abs(this.orbitYaw) + Math.abs(this.orbitPitch) * 1.4) / 0.65,
          0,
          1,
        );
        _lookGoal.set(
          targetX - sinH * forwardLook * orbitWeight,
          focusY,
          targetZ - cosH * forwardLook * orbitWeight,
        );
        if (this.isDraggingOrbit) {
          camAlpha = 1 - Math.exp(-12.0 * dt);
        }
      }
    }

    this.camera.position.lerp(_camGoal, camAlpha);
    // Final QA safety clamp ensures camera never enters rock/island/seabed geometry
    this.camera.position.y = clampCameraSafeY(
      this.camera.position.x,
      this.camera.position.z,
      this.camera.position.y,
      0.48,
    );
    _camTarget.lerp(_lookGoal, camAlpha);

    if (this.cameraShake > 0.002 && this.cameraMode !== 'firstPerson') {
      const mag = this.cameraShake * this.cameraShake * 0.65;
      this.camera.position.x += (Math.random() - 0.5) * mag;
      this.camera.position.y += (Math.random() - 0.5) * mag;
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
    }

    this.camera.lookAt(_camTarget);

    // Subtle speed & mood-responsive FOV (45° serene -> 48° base -> 52° fast rowing/sprinting)
    const speedMag =
      this.traversalMode === 'boat' ? Math.abs(this.boatState.speed) : this.playerState.speed;
    const desiredFov =
      this.isSleeping || this.stargazeTimer > 0
        ? 45
        : this.seatedProp !== null
          ? 46
          : 48 + THREE.MathUtils.clamp(speedMag / 6.5, 0, 1) * 4.0;
    this.targetFov = THREE.MathUtils.lerp(this.targetFov, desiredFov, Math.min(1, dt * 3.5));
    if (Math.abs(this.camera.fov - this.targetFov) > 0.02) {
      this.camera.fov = this.targetFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();

    // Real-GPU selectable frame pacing limiter (45 / 60 / 120 Hz)
    if (!this.isSoftwareGl) {
      const minInterval = 1000 / this.targetFps - 1.2;
      if (now - this.lastRenderAt < minInterval) {
        this.frameId = requestAnimationFrame(this.tick);
        return;
      }
      this.lastRenderAt = now;
    }

    const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = now;

    // Smoothed live FPS readout (~1Hz callback)
    this.fpsWindowFrames += 1;
    const fpsSpan = now - this.fpsWindowStart;
    if (fpsSpan >= 1000) {
      this.liveFps = Math.round((this.fpsWindowFrames * 1000) / fpsSpan);
      this.fpsWindowFrames = 0;
      this.fpsWindowStart = now;
      this.callbacksRef.current.onFpsUpdate?.(this.liveFps);
    }

    if (this.mode !== 'paused') {
      this.elapsed += dt;
      this.updateLightingMood(dt);
      if (this.mode === 'playing') {
        this.updateGameplay(dt);
      }
      this.updateWorldVisuals(dt);
      this.updateCamera(dt);
    }

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDownBound);
    canvas.removeEventListener('pointermove', this.handlePointerMoveBound);
    canvas.removeEventListener('pointerup', this.handlePointerUpBound);
    canvas.removeEventListener('pointercancel', this.handlePointerUpBound);
    canvas.removeEventListener('lostpointercapture', this.handlePointerUpBound);
    canvas.removeEventListener('wheel', this.handleWheelBound);
    canvas.removeEventListener('dblclick', this.handleDblClickBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('blur', this.handleBlurBound);
    document.removeEventListener('visibilitychange', this.handleVisibilityBound);
    this.sky.dispose();
    this.water.dispose();
    this.lakebed.dispose();
    this.world.dispose();
    this.mats.dispose();
    this.composer?.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (canvas.parentNode === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
