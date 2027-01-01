import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type {
  BoatSyncState,
  CoupleActivityKind,
  TargetFps,
  TimeMoodId,
  WishLanternData,
} from '../game/protocol';
import {
  MOOD_PRESETS,
  clampTargetFps,
  findReachedGate,
  resolveBoatStep,
  type GateDefinition,
} from '../game/rules';
import { LakeAudioEngine } from './audio';
import { createWorldMaterials, type WorldMaterials } from './materials';
import {
  createLakebedSystem,
  createSkySystem,
  createWaterSystem,
  type LakebedSystem,
  type SkySystem,
  type WaterSystem,
} from './waterAndSky';
import { buildLakeWorld, createLanternMesh, type AmbientLantern, type WorldHandles } from './worldBuilder';

export type CameraMode = 'chase' | 'romantic' | 'firstPerson' | 'aerial';
export type FishingVisualState = 'idle' | 'casting' | 'waiting' | 'bite' | 'caught' | 'missed';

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
  onReelKey?: () => void;
  onReactionHotkey?: (index: number) => void;
  onPositionUpdate?: (pos: { x: number; z: number; heading: number }) => void;
  onOrbitChange?: (active: boolean) => void;
  onFpsUpdate?: (fps: number) => void;
  onStartFromKey?: () => void;
}

const _camTarget = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _tempColor = new THREE.Color();
const _rodTipWorld = new THREE.Vector3();
const _bobberPos = new THREE.Vector3();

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
  private cameraMode: CameraMode = 'chase';
  private moodId: TimeMoodId = 'sunset';
  private moodBlend = 1;
  private partnerConnected = false;

  private fishingState: FishingVisualState = 'idle';
  private fishingCastAnim = 0;
  private bobberWorld = new THREE.Vector3(0, 0, 10);
  private bobberPulse = 0;

  private holdHandsTimer = 0;
  private slowDanceTimer = 0;
  private stargazeTimer = 0;
  private heartBurstTimer = 0;
  private shootingStarSpawnTimer = 2.4;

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
  private isDraggingOrbit = false;
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private orbitActiveNotified = false;

  private keys = new Set<string>();
  private strokeTimer = 0;
  private syncSendTimer = 0;
  private uiPosTimer = 0;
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
      this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.36, 0.55, 0.86));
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
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.isDraggingOrbit = true;
    this.activePointerId = e.pointerId;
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
    this.isDraggingOrbit = false;
    this.activePointerId = null;
    this.renderer.domElement.style.cursor = 'grab';
    try {
      this.renderer.domElement.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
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

  public setFishingState(state: FishingVisualState): void {
    this.fishingState = state;
    const rig = this.world.boat.fishingRig;
    const visible = state !== 'idle';
    rig.group.visible = visible;
    rig.bobber.visible = state === 'waiting' || state === 'bite' || state === 'casting';
    rig.line.visible = state === 'waiting' || state === 'bite' || state === 'casting';

    if (state === 'casting') {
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
      this.bobberPulse = 1.0;
      this.audio.unlock();
      this.audio.playCastSplash();
    } else if (state === 'bite') {
      this.bobberPulse = 1.0;
      this.audio.unlock();
      this.audio.playFishBite();
    } else if (state === 'caught') {
      this.audio.unlock();
      this.audio.playCatchFanfare();
      this.heartBurstTimer = Math.max(this.heartBurstTimer, 2.2);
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

  public triggerCoupleActivity(kind: CoupleActivityKind): void {
    this.audio.unlock();
    this.heartBurstTimer = 4.2;

    if (kind === 'hold_hands') {
      this.holdHandsTimer = 10.0;
      this.audio.playWarmMoment();
    } else if (kind === 'tea_toast') {
      this.world.boat.teaSet.visible = !this.world.boat.teaSet.visible;
      this.audio.playTeaClink();
    } else if (kind === 'stargaze') {
      this.stargazeTimer = 8.5;
      this.audio.playWarmMoment();
      for (let i = 0; i < 4; i++) {
        window.setTimeout(() => {
          if (!this.disposed) this.spawnShootingStar();
        }, i * 420);
      }
    } else if (kind === 'slow_dance') {
      this.slowDanceTimer = 9.0;
      this.audio.playSyncChord();
    } else if (kind === 'polaroid') {
      this.audio.playCameraShutter();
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

  public markCheckInVisited(spotId: string): void {
    this.visitedCheckIns.add(spotId);
    const beacon = this.world.checkInBeacons.find((b) => b.spot.id === spotId);
    if (beacon) {
      const mat = beacon.ring.material as THREE.MeshStandardMaterial;
      mat.color.set('#79b897');
      mat.emissive.set('#4c9e78');
      mat.emissiveIntensity = 0.5;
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
    this.completedGates.clear();
    this.visitedCheckIns.clear();
    for (const g of this.world.gates) {
      g.completed = false;
      g.glowSprite.material.opacity = 0.48;
      g.glowSprite.scale.set(5.2, 2.2, 1);
    }
    for (const b of this.world.checkInBeacons) {
      const mat = b.ring.material as THREE.MeshStandardMaterial;
      mat.color.set('#f5b8c6');
      mat.emissive.set('#f08ea8');
      mat.emissiveIntensity = 1.0;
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

    _tempColor.set(mood.fogColor);
    this.fog.color.lerp(_tempColor, alpha);
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, mood.fogDensity, alpha);

    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(
      this.renderer.toneMappingExposure,
      mood.exposure,
      alpha,
    );

    const glowStrength = mood.lanternGlow;
    for (const light of this.world.lanternLights) {
      light.intensity = THREE.MathUtils.lerp(light.intensity, glowStrength * 3.4, alpha);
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
    let forward = 0;
    let turn = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 0.7;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) turn += 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) turn -= 1;
    const boost = this.keys.has('Space') || this.oarImpulseBoost > 0.2;

    if (this.oarImpulseBoost > 0) {
      forward = Math.max(forward, this.oarImpulseBoost * 0.65);
      this.oarImpulseBoost = Math.max(0, this.oarImpulseBoost - dt * 1.4);
    }

    const next = resolveBoatStep(this.boatState, { forward, turn, boost }, dt);
    this.boatState.x = next.x;
    this.boatState.z = next.z;
    this.boatState.heading = next.heading;
    this.boatState.speed = next.speed;
    this.boatState.angularVel = next.angularVel;

    // Gentle reconciliation with remote boat when partner is steering strongly
    if (this.remoteBoatTarget && Math.abs(forward) === 0 && Math.abs(turn) === 0) {
      const blend = 1 - Math.exp(-3.8 * dt);
      this.boatState.x = THREE.MathUtils.lerp(this.boatState.x, this.remoteBoatTarget.x, blend);
      this.boatState.z = THREE.MathUtils.lerp(this.boatState.z, this.remoteBoatTarget.z, blend);
      this.boatState.heading = THREE.MathUtils.lerp(this.boatState.heading, this.remoteBoatTarget.heading, blend);
    }

    // Smooth, unhurried oar strokes synced gently to rowing input
    const fwdMag = Math.abs(forward);
    const isMovingInput = fwdMag > 0.05 || Math.abs(turn) > 0.05;
    const baseRate = fwdMag * (boost ? 2.6 : 2.05);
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
        this.audio.playOarSplash(boost ? 0.95 : 0.72);
        this.callbacksRef.current.onOarStroke?.(side, turn);
      }
    } else {
      this.strokeTimer = Math.min(this.strokeTimer, 0.9);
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

    // 1-vs-2 STRICT boat occupants: solo sits centered; partner appears only when connected!
    boat.partnerTwoVisibleGroup.visible = this.partnerConnected;
    const p1TargetX = this.partnerConnected ? (this.holdHandsTimer > 0 ? -0.17 : -0.24) : 0.0;
    const p2TargetX = this.holdHandsTimer > 0 ? 0.17 : 0.24;
    boat.partnerOne.position.x = THREE.MathUtils.lerp(boat.partnerOne.position.x, p1TargetX, Math.min(1, dt * 6));
    boat.partnerTwo.position.x = THREE.MathUtils.lerp(boat.partnerTwo.position.x, p2TargetX, Math.min(1, dt * 6));

    // Gentle breathing, smoothly damped rowing lean, and cozy head-tilt during hold_hands
    const p1LeanTarget = Math.sin(this.boatState.leftOarPhase) * 0.055 * this.oarAmpLeft;
    const p2LeanTarget = Math.sin(this.boatState.rightOarPhase + 0.25) * 0.055 * this.oarAmpRight;
    this.p1RowLean = THREE.MathUtils.damp(this.p1RowLean, p1LeanTarget, 5.5, dt);
    this.p2RowLean = THREE.MathUtils.damp(this.p2RowLean, p2LeanTarget, 5.5, dt);
    boat.partnerOne.rotation.x = this.p1RowLean + Math.sin(t * 1.15) * 0.014;
    boat.partnerOne.rotation.z = this.holdHandsTimer > 0 && this.partnerConnected ? -0.09 : swayDance * 0.6;
    boat.partnerTwo.rotation.x = this.p2RowLean + Math.cos(t * 1.05) * 0.014;
    boat.partnerTwo.rotation.z = this.holdHandsTimer > 0 ? 0.09 : swayDance * 0.6;

    const targetGlow = this.partnerConnected ? 0.94 : 0.8;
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

    // Animate fishing rod, floating bobber & dynamic catenary line
    const rig = boat.fishingRig;
    if (rig.group.visible) {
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

        // Compute rod tip in world space & fill 12-segment catenary curve
        boat.hullTilt.updateWorldMatrix(true, false);
        rig.rodPivot.updateWorldMatrix(true, false);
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

    // Shimmering koi fish arching gracefully out of the water
    for (const f of this.world.leapingFish) {
      const u = ((t + f.phase) % f.cycle) / f.cycle;
      if (u < 0.14) {
        const p = u / 0.14;
        const arc = Math.sin(p * Math.PI);
        f.mesh.visible = true;
        f.mesh.position.set(f.baseX + (p - 0.5) * 2.1, -0.15 + arc * 1.35, f.baseZ);
        f.mesh.rotation.z = (p - 0.5) * 1.5;
        f.mesh.rotation.y = Math.PI / 2;
      } else {
        f.mesh.visible = false;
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

    // Throttled HUD compass telemetry (~8Hz)
    this.uiPosTimer += dt;
    if (this.uiPosTimer >= 0.12 && this.mode === 'playing') {
      this.uiPosTimer = 0;
      this.callbacksRef.current.onPositionUpdate?.({
        x: this.boatState.x,
        z: this.boatState.z,
        heading: this.boatState.heading,
      });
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
      const bx = this.boatState.x;
      const bz = this.boatState.z;
      const h = this.boatState.heading;
      const sinH = Math.sin(h);
      const cosH = Math.cos(h);

      if (this.stargazeTimer > 0) {
        _camGoal.set(bx + sinH * 8.2, 2.35, bz + cosH * 8.2);
        _lookGoal.set(bx - sinH * 14.0, 9.8, bz - cosH * 14.0);
      } else if (this.cameraMode === 'firstPerson') {
        // Eye-level inside boat overlooking bow lantern, tea set, lotus vase & horizon
        const seatShiftX = this.partnerConnected ? -0.18 : 0.0;
        const eyeX = bx + cosH * seatShiftX - sinH * 0.14;
        const eyeZ = bz - sinH * seatShiftX - cosH * 0.14;
        const eyeY = 1.62 + Math.sin(t * 1.45) * 0.032;

        const lookYaw = h + this.orbitYaw;
        const lookPitch = THREE.MathUtils.clamp(0.02 + this.orbitPitch, -0.46, 0.72);
        const cosP = Math.cos(lookPitch);
        _camGoal.set(eyeX, eyeY, eyeZ);
        _lookGoal.set(
          eyeX - Math.sin(lookYaw) * cosP * 14.0,
          eyeY + Math.sin(lookPitch) * 14.0,
          eyeZ - Math.cos(lookYaw) * cosP * 14.0,
        );
        camAlpha = 1 - Math.exp(-15.0 * dt);
      } else {
        // Spherical free-look orbit around the boat for chase / romantic / aerial
        let baseDist = 11.8;
        let baseElev = 0.28;
        let baseYawOffset = 0;
        let forwardLook = 4.6;
        let focusY = 1.45;

        if (this.cameraMode === 'romantic') {
          baseDist = 5.2;
          baseElev = 0.22;
          baseYawOffset = 0.36;
          forwardLook = 1.6;
          focusY = 1.32;
        } else if (this.cameraMode === 'aerial') {
          baseDist = 20.5;
          baseElev = 0.68;
          baseYawOffset = 0;
          forwardLook = 1.2;
          focusY = 0.9;
        }

        const totalYaw = h + baseYawOffset + this.orbitYaw;
        const totalPitch = THREE.MathUtils.clamp(baseElev + this.orbitPitch, 0.06, 1.22);
        const dist = baseDist * this.orbitZoom;

        const horiz = Math.cos(totalPitch) * dist;
        const camY = Math.max(0.75, 1.05 + Math.sin(totalPitch) * dist);
        _camGoal.set(
          bx + Math.sin(totalYaw) * horiz,
          camY,
          bz + Math.cos(totalYaw) * horiz,
        );

        // Smoothly pull look target to center of boat when orbiting freely so faces/hull stay framed
        const orbitWeight = THREE.MathUtils.clamp(
          1 - (Math.abs(this.orbitYaw) + Math.abs(this.orbitPitch) * 1.4) / 0.65,
          0,
          1,
        );
        _lookGoal.set(
          bx - sinH * forwardLook * orbitWeight,
          focusY,
          bz - cosH * forwardLook * orbitWeight,
        );
        if (this.isDraggingOrbit) {
          camAlpha = 1 - Math.exp(-12.0 * dt);
        }
      }
    }

    this.camera.position.lerp(_camGoal, camAlpha);
    _camTarget.lerp(_lookGoal, camAlpha);

    if (this.cameraShake > 0.002 && this.cameraMode !== 'firstPerson') {
      const mag = this.cameraShake * this.cameraShake * 0.65;
      this.camera.position.x += (Math.random() - 0.5) * mag;
      this.camera.position.y += (Math.random() - 0.5) * mag;
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
    }

    this.camera.lookAt(_camTarget);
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
