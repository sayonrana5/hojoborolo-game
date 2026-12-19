import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CHARACTERS } from '../data/gameData';
import { useGameStore } from '../store/useGameStore';
import { getWorldFloorHeight, GROUND_Y } from './campusWorld';
import { ArticulatedCharacter, createStudentCharacter } from './models';
import { soundFX } from './sound';
import { setTextureAnisotropy } from './textures';
import { AABBCollider, buildHostelWorld, BuiltWorld, InteractableObject } from './world';

const PLAYER_RADIUS = 0.34;
const WALK_SPEED = 4.6;
const RUN_SPEED = 7.6;
const GRAVITY = 20.0;
const JUMP_VELOCITY = 7.0;

// Pre-allocated scratch math objects (Zero GC inside render loop)
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _skyDay = new THREE.Color(0x9ec5e6);
const _skyNoon = new THREE.Color(0x7db9e8);
const _skyEvening = new THREE.Color(0xe69f6b);
const _tmpColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class BTechGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world: BuiltWorld;
  private player: ArticulatedCharacter;
  private currentCharId = '';
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  // Timing
  private lastTime = 0;
  private elapsed = 0;
  private lastAlarmBeep = 0;
  private lastSnapshotTime = 0;
  private lastResetCounter = -1;
  private lastScoldNonce = 0;
  private shakeIntensity = 0;

  // Player Physics
  private playerPos = new THREE.Vector3(-1.4, 0, 0.9);
  private playerVelY = 0;
  private playerYaw = 0;
  private isGrounded = true;
  private coyoteTimer = 0;
  private walkPhase = 0;

  // Smooth third-person camera orbit (target + damped current)
  private camYawTarget = 0.0;
  private camPitchTarget = 0.28;
  private camYaw = 0.0;
  private camPitch = 0.28;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input
  private heldKeys = new Set<string>();
  private closestInteractable: InteractableObject | null = null;

  // Animated state
  private doorTargetAngle = 0;
  private classDoorTargetAngle = 0;
  private wardenBaseDir = 1;
  private steamTimer = 0;
  private particles: BurstParticle[] = [];
  private particleGeo = new THREE.SphereGeometry(0.055, 6, 6);

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    setTextureAnisotropy(this.renderer.capabilities.getMaxAnisotropy());
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9ec5e6);
    this.scene.fog = new THREE.FogExp2(0x9ec5e6, 0.0085);

    // Procedural Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.15, 220);

    // Build connected hostel + campus + classroom world
    this.world = buildHostelWorld();
    this.scene.add(this.world.root);
    this.scene.add(this.world.sunLight.target);

    // Spawn player character
    const state = useGameStore.getState();
    this.currentCharId = state.characterId;
    this.player = this.buildPlayerMesh(state.characterId);
    this.scene.add(this.player.group);
    this.syncPlayerFromStore();
    this.syncWorldVisuals();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
  }

  private buildPlayerMesh(characterId: string): ArticulatedCharacter {
    const def = CHARACTERS.find((c) => c.id === characterId) || CHARACTERS[0];
    return createStudentCharacter({
      shirtColor: def.shirtColor,
      pantsColor: def.pantsColor,
      skinColor: def.skinColor,
      hairColor: def.hairColor,
      shoeColor: def.shoeColor,
      hasBackpack: true,
    });
  }

  private syncPlayerFromStore() {
    const s = useGameStore.getState();
    if (s.characterId !== this.currentCharId) {
      this.scene.remove(this.player.group);
      this.currentCharId = s.characterId;
      this.player = this.buildPlayerMesh(s.characterId);
      this.scene.add(this.player.group);
    }
    const groundY = getWorldFloorHeight(s.playerSnapshot.x, s.playerSnapshot.z);
    this.playerPos.set(s.playerSnapshot.x, groundY, s.playerSnapshot.z);
    this.playerYaw = s.playerSnapshot.yaw;
    this.camYawTarget = this.playerYaw + Math.PI;
    this.camYaw = this.camYawTarget;
    this.playerVelY = 0;
    this.isGrounded = true;
    this.player.group.position.copy(this.playerPos);
    this.player.group.rotation.y = this.playerYaw;
    this.lastResetCounter = s.resetCounter;
  }

  private syncWorldVisuals() {
    const { flags } = useGameStore.getState();

    this.world.playerBed.messyBlanket.visible = !flags.bedMade;
    this.world.playerBed.neatBlanket.visible = flags.bedMade;

    this.world.alarmScreenMat.map = flags.alarmStopped ? this.world.alarmOffTex : this.world.alarmOnTex;
    this.world.alarmScreenMat.emissiveMap = this.world.alarmScreenMat.map;
    this.world.alarmScreenMat.emissiveIntensity = flags.alarmStopped ? 0.12 : 0.85;
    this.world.alarmScreenMat.needsUpdate = true;

    this.world.idCardMesh.visible = !flags.idCardFound;
    this.world.laundryPile.visible = !flags.laundryDone;
    this.world.notesMesh.visible = !(flags.laptopPacked && flags.notesPacked);

    const screenTex = flags.codingQuizSolved ? this.world.laptopFixedTex : this.world.laptopBuggyTex;
    if (this.world.laptopScreenMat.map !== screenTex) {
      this.world.laptopScreenMat.map = screenTex;
      this.world.laptopScreenMat.emissiveMap = screenTex;
      this.world.laptopScreenMat.needsUpdate = true;
    }

    // Room 204 & Classroom 101 Doors
    this.doorTargetAngle = flags.doorUnlocked ? Math.PI * 0.58 : 0;
    this.world.doorCollider.active = !flags.doorUnlocked;

    this.classDoorTargetAngle = flags.classroomDoorOpen ? -Math.PI * 0.56 : 0;
    this.world.campus.classroomDoorCollider.active = !flags.classroomDoorOpen;

    const setMarkerActive = (id: string, show: boolean) => {
      const it = this.world.interactables.find((x) => x.id === id);
      if (it && it.marker) it.marker.visible = show;
    };
    setMarkerActive('alarm', !flags.alarmStopped);
    setMarkerActive('bed', !flags.bedMade);
    setMarkerActive('id_card', !flags.idCardFound);
    setMarkerActive('study_desk', !(flags.laptopPacked && flags.notesPacked) || !flags.codingQuizSolved);
    setMarkerActive('raju', !flags.rajuAwake);
    setMarkerActive('room_door', !flags.doorUnlocked);
    setMarkerActive('water_cooler', !flags.waterRefilled);
    setMarkerActive('notice_board', !flags.noticeRead);
    setMarkerActive('maggi', !flags.maggiCooked);
    setMarkerActive('almirah', !flags.almirahSearched);
    setMarkerActive('classroom_door', !flags.classroomDoorOpen);
    setMarkerActive('player_bench', !flags.attendedLecture);
  }

  private getNextWaypointTarget(): THREE.Vector3 {
    const s = useGameStore.getState();
    const { flags } = s;
    if (!flags.leftHostelRoom) return new THREE.Vector3(0, 1.9, -4.0);
    if (!flags.crossedCorridor) return new THREE.Vector3(11.8, 1.9, -5.9);
    if (!flags.exitedHostel) return new THREE.Vector3(22.2, GROUND_Y + 2.2, -5.9);
    if (!flags.reachedGate) return new THREE.Vector3(46.0, GROUND_Y + 2.4, -6.0);
    if (!flags.enteredAcademic) return new THREE.Vector3(68.0, GROUND_Y + 2.4, -6.0);
    if (!flags.foundClassroom101) return new THREE.Vector3(74.8, GROUND_Y + 2.2, -6.0);
    if (!flags.enteredClassroom) return new THREE.Vector3(77.5, GROUND_Y + 2.2, -6.0);
    if (!flags.attendedLecture) return new THREE.Vector3(78.66, GROUND_Y + 1.9, -3.15);
    if (!flags.gotScolded) return new THREE.Vector3(87.3, GROUND_Y + 2.8, -6.0);
    return new THREE.Vector3(89.5, GROUND_Y + 2.9, -6.0);
  }

  private updateZoneMissionProgress() {
    const s = useGameStore.getState();
    const { flags } = s;
    const x = this.playerPos.x;
    const z = this.playerPos.z;

    if (!flags.leftHostelRoom && z < -4.25) {
      s.setFlag('leftHostelRoom', true);
      s.completeMission('step_1_leave_room');
    }
    if (!flags.crossedCorridor && x > 6.5 && z < -4.0) {
      s.setFlag('crossedCorridor', true);
      s.completeMission('step_2_corridor');
    }
    if (!flags.exitedHostel && x > 21.8) {
      s.setFlag('exitedHostel', true);
      s.completeMission('step_3_exit_hostel');
      s.pushToast('Outside Hostel Block B! Follow the main road east to the College Gate.', 'info');
    }
    if (!flags.reachedGate && x > 45.2) {
      s.setFlag('reachedGate', true);
      s.completeMission('step_4_college_gate');
      s.pushToast('Reached College Main Gate! Academic Block A is straight ahead.', 'info');
    }
    if (!flags.enteredAcademic && x > 68.3 && z > -14 && z < 2) {
      s.setFlag('enteredAcademic', true);
      s.completeMission('step_5_academic_building');
    }
    if (!flags.foundClassroom101 && x > 72.5 && z > -14 && z < 2) {
      s.setFlag('foundClassroom101', true);
      s.completeMission('step_6_find_101');
    }
    if (!flags.enteredClassroom && x > 76.4 && z > -14 && z < 2) {
      s.setFlag('enteredClassroom', true);
      s.completeMission('step_7_enter_101');
      s.pushToast('Inside Classroom LH-101! Sit on the marked empty bench (E).', 'info');
    }
  }

  private spawnBurst(origin: THREE.Vector3, colorHex: number, count = 10, upward = 2.2) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat.clone());
      mesh.position.copy(origin);
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.6;
      const vel = new THREE.Vector3(Math.cos(ang) * spd, upward * (0.4 + Math.random() * 0.8), Math.sin(ang) * spd);
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: 0, maxLife: 0.55 + Math.random() * 0.35 });
    }
  }

  private releasePointerLockSafe() {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // ignore sandbox errors
    }
  }

  private handlePointerLockChange = () => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    useGameStore.getState().setPointerLocked(locked);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    const store = useGameStore.getState();

    if (store.screen === 'title' && (code === 'Enter' || code === 'Space')) {
      store.setScreen('charSelect');
      return;
    }

    if (code === 'Escape') {
      if (document.pointerLockElement === this.renderer.domElement) {
        this.releasePointerLockSafe();
        return;
      }
      if (store.activeDialogue) {
        store.closeDialogue();
      } else if (store.activeChallenge) {
        store.closeCodingChallenge();
      } else if (store.activePanel !== 'none') {
        store.setActivePanel('none');
      } else if (store.screen === 'playing') {
        store.setScreen('paused');
      } else if (store.screen === 'paused') {
        store.setScreen('playing');
      }
      return;
    }

    if (store.screen !== 'playing') return;

    if (!e.repeat && !store.activeDialogue && !store.activeChallenge) {
      if (code === 'KeyI') {
        this.releasePointerLockSafe();
        store.togglePanel('inventory');
        return;
      }
      if (code === 'KeyJ') {
        this.releasePointerLockSafe();
        store.togglePanel('missions');
        return;
      }
      if (code === 'KeyM') {
        this.releasePointerLockSafe();
        store.togglePanel('map');
        return;
      }
      if (code === 'KeyT') {
        this.releasePointerLockSafe();
        store.togglePanel('timetable');
        return;
      }
      if (code === 'KeyP') {
        this.releasePointerLockSafe();
        store.togglePanel('profile');
        return;
      }
      if (code === 'KeyE') {
        this.tryInteract();
        return;
      }
      if (code === 'Space' && store.activePanel === 'none') {
        // Stand up if seated on classroom bench!
        if (store.flags.isSeated) {
          store.setFlag('isSeated', false);
          this.playerPos.x -= 0.72;
          this.playerPos.y = getWorldFloorHeight(this.playerPos.x, this.playerPos.z);
          store.pushToast('Stood up from bench.', 'info');
          return;
        }
        if (this.isGrounded || this.coyoteTimer > 0) {
          this.playerVelY = JUMP_VELOCITY;
          this.isGrounded = false;
          this.coyoteTimer = 0;
          soundFX.jump();
          this.spawnBurst(this.playerPos, 0xd6d3d1, 5, 1.0);
        }
      }
    }

    this.heldKeys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private handleBlur = () => {
    this.heldKeys.clear();
    this.isDragging = false;
  };

  private handlePointerDown = (e: PointerEvent) => {
    const store = useGameStore.getState();
    if (store.screen !== 'playing' || store.activePanel !== 'none' || store.activeDialogue || store.activeChallenge) {
      return;
    }

    // Attempt Pointer Lock smoothly on canvas click for comfortable FPS/TPS mouse look
    if (e.button === 0 && document.pointerLockElement !== this.renderer.domElement) {
      try {
        const res = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => undefined);
      } catch {
        // Drag fallback still works seamlessly
      }
    }

    if (e.button === 0 || e.button === 2) {
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const store = useGameStore.getState();
    if (store.screen !== 'playing' || store.activePanel !== 'none' || store.activeDialogue || store.activeChallenge) {
      return;
    }

    const isLocked = document.pointerLockElement === this.renderer.domElement;
    if (!isLocked && !this.isDragging) return;

    const rawDx = isLocked ? e.movementX : e.clientX - this.lastPointerX;
    const rawDy = isLocked ? e.movementY : e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    // Spike clamp prevents sudden camera jumps on pointer-lock enter/exit
    const dx = THREE.MathUtils.clamp(rawDx, -80, 80);
    const dy = THREE.MathUtils.clamp(rawDy, -80, 80);

    const sens = (isLocked ? 0.0022 : 0.0042) * store.settings.mouseSensitivity;
    this.camYawTarget -= dx * sens;
    const inv = store.settings.invertY ? -1 : 1;
    this.camPitchTarget = THREE.MathUtils.clamp(this.camPitchTarget + dy * sens * inv, 0.06, 0.85);
  };

  private handlePointerUp = () => {
    this.isDragging = false;
  };

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
  }

  private resolveCollisions(pos: THREE.Vector3) {
    for (let i = 0; i < this.world.colliders.length; i++) {
      const c: AABBCollider = this.world.colliders[i];
      if (!c.active) continue;
      const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = PLAYER_RADIUS - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          const left = pos.x - c.minX;
          const right = c.maxX - pos.x;
          const top = pos.z - c.minZ;
          const bottom = c.maxZ - pos.z;
          const minEdge = Math.min(left, right, top, bottom);
          if (minEdge === left) pos.x = c.minX - PLAYER_RADIUS;
          else if (minEdge === right) pos.x = c.maxX + PLAYER_RADIUS;
          else if (minEdge === top) pos.z = c.minZ - PLAYER_RADIUS;
          else pos.z = c.maxZ + PLAYER_RADIUS;
        }
      }
    }
    // World outer bounds safety
    pos.x = THREE.MathUtils.clamp(pos.x, -12.6, 91.5);
    pos.z = THREE.MathUtils.clamp(pos.z, -29.0, 17.5);
  }

  private findClosestInteractable(): InteractableObject | null {
    const store = useGameStore.getState();
    const { flags } = store;
    let best: InteractableObject | null = null;
    let bestDist = Infinity;

    for (const item of this.world.interactables) {
      if (!item.active) continue;
      if (item.id === 'alarm' && flags.alarmStopped) continue;
      if (item.id === 'bed' && flags.bedMade) continue;
      if (item.id === 'id_card' && flags.idCardFound) continue;
      if (item.id === 'laundry' && flags.laundryDone) continue;

      const dx = this.playerPos.x - item.position.x;
      const dz = this.playerPos.z - item.position.z;
      const dy = Math.abs(this.playerPos.y - item.position.y);
      if (dy > 2.6) continue;
      const dist = Math.hypot(dx, dz);
      if (dist <= item.radius && dist < bestDist) {
        bestDist = dist;
        best = item;
      }
    }

    if (best) {
      if (best.id === 'room_door') {
        best.label = flags.doorUnlocked ? 'Close Room 204 Door' : 'Open Room 204 Door';
        best.hint = flags.doorUnlocked ? 'Shut door behind you' : 'Exit to hostel corridor';
      } else if (best.id === 'classroom_door') {
        best.label = flags.classroomDoorOpen ? 'Close LH-101 Door' : 'Open Classroom LH-101';
        best.hint = flags.classroomDoorOpen ? 'Maths lecture inside' : 'Enter Engineering Maths I';
      } else if (best.id === 'player_bench') {
        best.label = flags.isSeated ? 'Stand Up from Bench' : 'Sit on Bench (LH-101)';
        best.hint = flags.isSeated ? 'Press E or Space to stand' : 'Attend Maths lecture & attendance check';
      } else if (best.id === 'study_desk') {
        if (!flags.laptopPacked || !flags.notesPacked) {
          best.label = 'Pack Laptop & Maths Notes';
          best.hint = 'Grab essentials for 9 AM lecture';
        } else if (!flags.codingQuizSolved) {
          best.label = 'Debug main.c on Laptop';
          best.hint = 'Optional mini-challenge (+Coding Skill)';
        } else {
          best.label = 'Laptop (0 Errors!)';
          best.hint = 'main.c compiled cleanly';
        }
      } else if (best.id === 'maggi') {
        best.label = flags.maggiCooked ? 'Kettle Already Used' : 'Boil Masala Maggi';
        best.hint = flags.maggiCooked ? 'Don’t let Warden smell it!' : 'Adds Hot Maggi cup to Inventory';
      } else if (best.id === 'almirah') {
        best.label = flags.almirahSearched ? 'Steel Almirah (Empty)' : 'Search Winter Jacket';
        best.hint = flags.almirahSearched ? 'Clothes barely hanging on' : 'Maybe emergency cash inside?';
      }
    }

    return best;
  }

  public tryInteract() {
    const target = this.closestInteractable;
    if (!target) return;
    const s = useGameStore.getState();
    const { flags } = s;

    // Release pointer lock whenever opening a dialogue/quiz
    const releaseForUI = () => this.releasePointerLockSafe();

    switch (target.id) {
      case 'alarm':
        soundFX.alarmStop();
        s.setFlag('alarmStopped', true);
        s.applyStatsDelta({ stress: -8 });
        s.completeMission('stop_alarm');
        this.spawnBurst(target.position, 0xfef08a, 10, 2.0);
        break;

      case 'bed':
        soundFX.doorOpen();
        s.setFlag('bedMade', true);
        s.applyStatsDelta({ reputation: 5, stress: -4 });
        s.completeMission('make_bed');
        this.spawnBurst(target.position, 0x2dd4bf, 10, 2.1);
        break;

      case 'id_card':
        s.setFlag('idCardFound', true);
        s.addItem('id_card', 1);
        s.completeMission('find_id');
        this.spawnBurst(target.position, 0xfacc15, 12, 2.4);
        break;

      case 'study_desk':
        if (!flags.laptopPacked || !flags.notesPacked) {
          s.setFlag('laptopPacked', true);
          s.setFlag('notesPacked', true);
          s.addItem('laptop', 1);
          s.addItem('maths_notes', 1);
          s.completeMission('pack_bag');
          this.spawnBurst(target.position, 0x38bdf8, 12, 2.2);
          s.pushToast('Laptop & Maths Notes packed! Press E again to fix main.c bug.', 'info');
        } else if (!flags.codingQuizSolved) {
          releaseForUI();
          s.openCodingChallenge();
        } else {
          s.pushToast('main.c already compiles with 0 errors. Legendary.', 'success');
        }
        break;

      case 'raju':
        releaseForUI();
        s.setFlag('rajuAwake', true);
        s.openDialogue('raju_sleepy');
        break;

      case 'room_door':
        soundFX.doorOpen();
        s.setFlag('doorUnlocked', !flags.doorUnlocked);
        if (!flags.doorUnlocked) {
          s.pushToast('Room 204 open! Follow the corridor east to the stairs.', 'info');
        }
        break;

      case 'classroom_door':
        soundFX.doorOpen();
        s.setFlag('classroomDoorOpen', !flags.classroomDoorOpen);
        if (!flags.classroomDoorOpen) {
          s.pushToast('Classroom LH-101 open! Walk inside and take a bench.', 'info');
        }
        break;

      case 'player_bench':
        if (flags.isSeated) {
          s.setFlag('isSeated', false);
          this.playerPos.x -= 0.72;
          this.playerPos.y = GROUND_Y;
          s.pushToast('Stood up from bench.', 'info');
        } else {
          s.setFlag('isSeated', true);
          s.setFlag('attendedLecture', true);
          s.completeMission('step_8_attend_lecture');
          this.playerPos.set(this.world.campus.seatAnchor.x, GROUND_Y - 0.12, this.world.campus.seatAnchor.z);
          this.playerYaw = Math.PI / 2;
          this.camYawTarget = -Math.PI / 2 + 0.12;
          this.camPitchTarget = 0.24;
          s.pushToast('Seated in LH-101! Prof. Kulkarni spotted you...', 'funny');
          releaseForUI();
          if (!flags.gotScolded) {
            const dlg = flags.isLateForClass || s.timeMinutes >= 540 ? 'prof_kulkarni_late' : 'prof_kulkarni_ontime';
            window.setTimeout(() => {
              useGameStore.getState().openDialogue(dlg);
            }, 350);
          }
        }
        break;

      case 'prof_kulkarni':
        releaseForUI();
        if (!flags.gotScolded) {
          const dlg = flags.isLateForClass || s.timeMinutes >= 540 ? 'prof_kulkarni_late' : 'prof_kulkarni_ontime';
          s.openDialogue(dlg);
        } else if (!flags.classroomTaskDone) {
          s.openMathsChallenge();
        } else {
          s.openDialogue('prof_kulkarni_assignment');
        }
        break;

      case 'blackboard':
        releaseForUI();
        s.openMathsChallenge();
        break;

      case 'water_cooler':
        soundFX.waterFill();
        if (!flags.waterRefilled) {
          s.setFlag('waterRefilled', true);
          s.removeItem('water_bottle', 1);
          s.addItem('water_bottle_full', 1);
          s.completeMission('refill_water');
          this.spawnBurst(target.position, 0x38bdf8, 12, 2.0);
        } else {
          s.applyStatsDelta({ energy: 8 });
          s.pushToast('Quick sip of cold cooler water! +8 Energy.', 'success');
        }
        break;

      case 'notice_board':
        releaseForUI();
        s.setFlag('noticeRead', true);
        s.openDialogue('notice_board');
        break;

      case 'campus_notice':
        releaseForUI();
        s.openDialogue('campus_notice');
        break;

      case 'warden':
        releaseForUI();
        s.setFlag('wardenTalked', true);
        s.openDialogue('warden_sharma');
        break;

      case 'security_guard':
        releaseForUI();
        s.setFlag('guardChecked', true);
        s.openDialogue('security_guard');
        break;

      case 'receptionist':
        releaseForUI();
        s.openDialogue('receptionist');
        break;

      case 'canteen_uncle':
        releaseForUI();
        s.openDialogue('canteen_uncle');
        break;

      case 'library_desk':
        releaseForUI();
        s.openDialogue('library_desk');
        break;

      case 'computer_lab':
        releaseForUI();
        s.openDialogue('computer_lab');
        break;

      case 'faculty_room':
        releaseForUI();
        s.openDialogue('faculty_room');
        break;

      case 'neighbor_203':
        releaseForUI();
        s.setFlag('neighbor203Visited', true);
        s.openDialogue('neighbor_203');
        break;

      case 'neighbor_205':
        releaseForUI();
        s.setFlag('neighbor205Visited', true);
        s.openDialogue('neighbor_205');
        break;

      case 'washroom':
        releaseForUI();
        s.setFlag('freshenedUp', true);
        s.openDialogue('bathroom_door');
        break;

      case 'maggi':
        if (!flags.maggiCooked) {
          soundFX.kettleBoil();
          s.setFlag('maggiCooked', true);
          s.addItem('maggi_cup', 1);
          this.spawnBurst(this.world.steamOrigin, 0xf8fafc, 14, 2.6);
          s.pushToast('Cooked Masala Maggi! Open Inventory (I) to eat it.', 'funny');
        } else {
          s.pushToast('Kettle is resting. Don’t push Warden Sharma’s nose!', 'warn');
        }
        break;

      case 'almirah':
        if (!flags.almirahSearched) {
          soundFX.coin();
          s.setFlag('almirahSearched', true);
          s.applyStatsDelta({ pocketMoney: 100 });
          s.addItem('cash_note', 1);
          this.spawnBurst(target.position, 0xfacc15, 12, 2.2);
          s.pushToast('Found ₹100 in your winter jacket pocket! Pure euphoria.', 'funny');
        } else {
          s.pushToast('Just 3 mismatched socks and a college fest T-shirt.', 'info');
        }
        break;

      case 'laundry':
        soundFX.pickup();
        s.setFlag('laundryDone', true);
        s.applyStatsDelta({ reputation: 6, stress: -5 });
        this.spawnBurst(target.position, 0x60a5fa, 10, 1.9);
        s.pushToast('Laundry dumped into basket. Room looks 40% more civilized!', 'success');
        break;

      case 'guitar':
        soundFX.guitarStrum();
        s.setFlag('guitarPlayed', true);
        s.applyStatsDelta({ stress: -8, communication: 2 });
        this.spawnBurst(target.position, 0xfbbf24, 8, 2.1);
        s.pushToast('Played a soulful campus chord. -8 Stress!', 'funny');
        break;

      case 'balcony':
        if (!flags.balconyVisited) {
          s.setFlag('balconyVisited', true);
          s.applyStatsDelta({ stress: -10, energy: 6 });
          s.pushToast('Morning campus breeze! That Academic Block awaits you.', 'info');
        } else {
          s.applyStatsDelta({ stress: -3 });
          s.pushToast('Fresh air break taken. -3 Stress.', 'info');
        }
        break;

      default:
        // Classroom student NPC dialogues
        if (target.id.startsWith('stu_')) {
          releaseForUI();
          s.openDialogue(target.id);
        }
        break;
    }

    s.saveGame({ x: this.playerPos.x, z: this.playerPos.z, yaw: this.playerYaw });
    this.syncWorldVisuals();
  }

  private updateLighting(timeMinutes: number) {
    const t = THREE.MathUtils.clamp((timeMinutes - 480) / 600, 0, 1);
    if (t < 0.45) _tmpColor.copy(_skyDay).lerp(_skyNoon, t / 0.45);
    else _tmpColor.copy(_skyNoon).lerp(_skyEvening, (t - 0.45) / 0.55);
    this.scene.background = _tmpColor;
    if (this.scene.fog instanceof THREE.FogExp2) this.scene.fog.color.copy(_tmpColor);

    // Follow player smoothly with shadow-casting directional light
    const sunAngle = THREE.MathUtils.lerp(0.65, 2.0, t);
    this.world.sunLight.target.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    this.world.sunLight.position.set(
      this.playerPos.x + Math.cos(sunAngle) * 18,
      this.playerPos.y + 18,
      this.playerPos.z + 14
    );
  }

  private updateCameraTitle() {
    const a = this.elapsed * 0.22;
    this.camera.position.set(Math.sin(a) * 2.1 - 0.4, 2.15 + Math.sin(a * 0.7) * 0.15, 2.65 + Math.cos(a) * 0.55);
    this.camera.lookAt(0.4, 1.15, -1.6);
  }

  private updateCameraGameplay(dt: number) {
    if (this.heldKeys.has('ArrowLeft')) this.camYawTarget += 1.9 * dt;
    if (this.heldKeys.has('ArrowRight')) this.camYawTarget -= 1.9 * dt;

    // Smoothly damp yaw & pitch targets to avoid jerky camera jumps
    this.camYaw = THREE.MathUtils.damp(this.camYaw, this.camYawTarget, 12, dt);
    this.camPitch = THREE.MathUtils.damp(this.camPitch, this.camPitchTarget, 12, dt);

    const inHostelRoom = this.playerPos.x < 4.5 && this.playerPos.z >= -4.0 && this.playerPos.z <= 5.8;
    const inCorridor = this.playerPos.x <= 13.0 && this.playerPos.z < -4.0;
    const inAcademic = this.playerPos.x >= 68.0 && this.playerPos.x <= 92.2 && this.playerPos.z >= -14.0 && this.playerPos.z <= 2.0;

    const camDist = inHostelRoom ? 3.5 : inCorridor ? 3.4 : inAcademic ? 3.8 : 4.8;
    const targetX = this.playerPos.x;
    const targetY = this.playerPos.y + 1.38;
    const targetZ = this.playerPos.z;
    _camTarget.set(targetX, targetY, targetZ);

    const horiz = Math.cos(this.camPitch) * camDist;
    const offsetX = Math.sin(this.camYaw) * horiz;
    const offsetZ = Math.cos(this.camYaw) * horiz;
    const offsetY = Math.sin(this.camPitch) * camDist + 0.55;

    _desiredCamPos.set(targetX + offsetX, targetY + offsetY, targetZ + offsetZ);

    // Clamp softly inside indoor enclosures so walls/ceilings never block view
    if (inHostelRoom) {
      _desiredCamPos.x = THREE.MathUtils.clamp(_desiredCamPos.x, -4.05, 4.05);
      _desiredCamPos.z = THREE.MathUtils.clamp(_desiredCamPos.z, -3.75, 5.45);
      _desiredCamPos.y = THREE.MathUtils.clamp(_desiredCamPos.y, 1.15, 3.65);
    } else if (inCorridor) {
      _desiredCamPos.x = THREE.MathUtils.clamp(_desiredCamPos.x, -12.4, 13.2);
      _desiredCamPos.z = THREE.MathUtils.clamp(_desiredCamPos.z, -7.45, -4.25);
      _desiredCamPos.y = THREE.MathUtils.clamp(_desiredCamPos.y, 1.15, 3.65);
    } else if (inAcademic) {
      _desiredCamPos.x = THREE.MathUtils.clamp(_desiredCamPos.x, 68.5, 91.5);
      _desiredCamPos.z = THREE.MathUtils.clamp(_desiredCamPos.z, -13.5, 1.5);
      _desiredCamPos.y = THREE.MathUtils.clamp(_desiredCamPos.y, GROUND_Y + 1.15, GROUND_Y + 4.15);
    } else {
      _desiredCamPos.y = Math.max(getWorldFloorHeight(_desiredCamPos.x, _desiredCamPos.z) + 0.9, _desiredCamPos.y);
    }

    // Apply decaying scold camera shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.002) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 8, dt);
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, 10, dt) + shakeX;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, 10, dt) + shakeY;
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, 10, dt);
    this.camera.lookAt(_camTarget);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    const store = useGameStore.getState();

    if (store.resetCounter !== this.lastResetCounter) {
      this.syncPlayerFromStore();
      this.syncWorldVisuals();
    }

    if (store.scoldShakeNonce !== this.lastScoldNonce) {
      this.lastScoldNonce = store.scoldShakeNonce;
      this.shakeIntensity = 0.28;
    }

    // Animate ceiling fans (Hostel + Classroom)
    for (const fan of this.world.ceilingFans) fan.rotation.y += dt * 7.2;
    for (const fan of this.world.campus.classroomFans) fan.rotation.y += dt * 6.4;

    // Gentle balcony curtains sway
    this.world.curtains.forEach((c, idx) => {
      c.rotation.y = Math.sin(this.elapsed * 1.15 + idx * 1.4) * 0.09;
    });

    // Smooth door hinges
    this.world.doorPivot.rotation.y = THREE.MathUtils.damp(this.world.doorPivot.rotation.y, this.doorTargetAngle, 8, dt);
    this.world.campus.classroomDoorPivot.rotation.y = THREE.MathUtils.damp(
      this.world.campus.classroomDoorPivot.rotation.y,
      this.classDoorTargetAngle,
      8,
      dt
    );

    // Floating bob on interact markers
    for (const it of this.world.interactables) {
      if (it.marker && it.marker.visible) {
        it.marker.position.y = (it.marker.userData.baseY as number) + Math.sin(this.elapsed * 3.1 + it.position.x) * 0.09;
        it.marker.rotation.y += dt * 1.9;
      }
    }

    // Floating Waypoint Navigation Beacon pointing at current mission target!
    const wp = this.getNextWaypointTarget();
    this.world.campus.navBeacon.position.set(wp.x, wp.y + 0.35 + Math.sin(this.elapsed * 3.5) * 0.2, wp.z);
    this.world.campus.navBeacon.rotation.y += dt * 2.2;

    this.world.exitBeacon.rotation.z += dt * 0.8;

    // Animate fountain water shimmer
    this.world.campus.fountainWater.scale.setScalar(0.97 + Math.sin(this.elapsed * 2.2) * 0.02);

    // Animate 8 Classroom Student NPCs
    for (const npc of this.world.campus.classroomNPCs) {
      const p = this.elapsed + npc.phaseOffset;
      if (npc.role === 'sleepy') {
        npc.char.head.rotation.x = 0.25 + Math.sin(p * 1.4) * 0.22;
      } else if (npc.role === 'topper') {
        npc.char.rightArm.rotation.x = -0.85 + Math.sin(p * 6.5) * 0.14;
      } else if (npc.role === 'funny' || npc.role === 'cr') {
        npc.char.head.rotation.y = Math.sin(p * 1.8) * 0.24;
      } else {
        npc.char.body.position.y = 0.78 + Math.sin(p * 2.2) * 0.015;
      }
    }

    // Animate Prof. Kulkarni (strict lecturing / arm wave when scolding!)
    const prof = this.world.campus.profChar;
    const isScolding = store.activeDialogue?.speaker.includes('Kulkarni');
    if (isScolding) {
      prof.rightArm.rotation.x = -1.6 + Math.sin(this.elapsed * 14) * 0.45;
      prof.head.rotation.y = Math.sin(this.elapsed * 9) * 0.2;
    } else {
      prof.rightArm.rotation.x = -0.5 + Math.sin(this.elapsed * 2.8) * 0.18;
      prof.head.rotation.y = Math.sin(this.elapsed * 1.3) * 0.3;
    }

    // Alarm vibration & soft periodic beep inside room
    if (!store.flags.alarmStopped && store.screen === 'playing' && this.playerPos.x < 6) {
      this.world.alarmPhoneMesh.rotation.z = Math.sin(this.elapsed * 42) * 0.09;
      if (now - this.lastAlarmBeep > 2400) {
        this.lastAlarmBeep = now;
        soundFX.alarmBeep();
      }
    } else {
      this.world.alarmPhoneMesh.rotation.z = 0;
    }

    // Raju idle/awake
    if (store.flags.rajuAwake) {
      this.world.rajuChar.body.position.y = 0.78 + Math.sin(this.elapsed * 4.5) * 0.02;
      this.world.rajuChar.rightArm.rotation.x = -0.6 + Math.sin(this.elapsed * 6) * 0.25;
      this.world.rajuChar.head.rotation.y = Math.sin(this.elapsed * 2) * 0.25;
    } else {
      this.world.rajuChar.body.position.y = 0.78 + Math.sin(this.elapsed * 1.8) * 0.015;
      this.world.rajuChar.head.rotation.x = 0.35 + Math.sin(this.elapsed * 1.8) * 0.06;
      this.world.rajuChar.rightArm.rotation.x = 0;
    }

    // Warden Sharma corridor patrol
    if (!store.activeDialogue && store.screen === 'playing') {
      const wardenPos = this.world.wardenChar.group.position;
      wardenPos.x += this.wardenBaseDir * dt * 1.05;
      if (wardenPos.x > 6.4) this.wardenBaseDir = -1;
      if (wardenPos.x < -5.2) this.wardenBaseDir = 1;
      this.world.wardenChar.group.rotation.y = this.wardenBaseDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      const wPhase = this.elapsed * 4.8;
      this.world.wardenChar.leftLeg.rotation.x = Math.sin(wPhase) * 0.35;
      this.world.wardenChar.rightLeg.rotation.x = -Math.sin(wPhase) * 0.35;
      this.world.wardenChar.leftArm.rotation.x = -Math.sin(wPhase) * 0.25;
      this.world.wardenChar.rightArm.rotation.x = Math.sin(wPhase) * 0.25;

      const wIt = this.world.interactables.find((x) => x.id === 'warden');
      if (wIt) {
        wIt.position.set(wardenPos.x, 1.1, wardenPos.z);
        if (wIt.marker) wIt.marker.position.set(wardenPos.x, 2.25 + Math.sin(this.elapsed * 3) * 0.08, wardenPos.z);
      }
    }

    // Maggi steam
    if (store.flags.maggiCooked) {
      this.steamTimer += dt;
      if (this.steamTimer > 0.35) {
        this.steamTimer = 0;
        this.spawnBurst(this.world.steamOrigin, 0xf8fafc, 1, 1.1);
      }
    }

    // Active gameplay loop
    if (store.screen === 'playing' && store.activePanel === 'none' && !store.activeDialogue && !store.activeChallenge) {
      if (store.settings.dayNightAuto) {
        store.advanceClock(dt * 0.28); // Calm realistic pacing to walk from hostel to classroom!
      }
      this.updateLighting(store.timeMinutes);

      // Seated posture handling
      if (store.flags.isSeated) {
        this.player.leftLeg.rotation.x = -Math.PI / 2.2;
        this.player.rightLeg.rotation.x = -Math.PI / 2.2;
        this.player.leftArm.rotation.x = -0.55;
        this.player.rightArm.rotation.x = -0.55;
        this.player.body.position.y = 0.78 + Math.sin(this.elapsed * 2) * 0.015;
      } else {
        let inputFwd = 0;
        let inputRight = 0;
        if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) inputFwd += 1;
        if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) inputFwd -= 1;
        if (this.heldKeys.has('KeyD')) inputRight += 1;
        if (this.heldKeys.has('KeyA')) inputRight -= 1;

        const sprinting = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight');
        const moving = inputFwd !== 0 || inputRight !== 0;

        if (moving) {
          this.camera.getWorldDirection(_camForward);
          _camForward.y = 0;
          _camForward.normalize();
          _camRight.crossVectors(_camForward, THREE.Object3D.DEFAULT_UP).normalize();

          _moveDir.set(0, 0, 0);
          _moveDir.addScaledVector(_camForward, inputFwd);
          _moveDir.addScaledVector(_camRight, inputRight);
          _moveDir.normalize();

          const spd = sprinting ? RUN_SPEED : WALK_SPEED;
          this.playerPos.x += _moveDir.x * spd * dt;
          this.playerPos.z += _moveDir.z * spd * dt;

          const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
          let diff = targetYaw - this.playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerYaw += diff * Math.min(1, dt * 13);

          this.walkPhase += dt * (sprinting ? 14 : 9.5);
          const swing = sprinting ? 0.65 : 0.44;
          this.player.leftLeg.rotation.x = Math.sin(this.walkPhase) * swing;
          this.player.rightLeg.rotation.x = -Math.sin(this.walkPhase) * swing;
          this.player.leftArm.rotation.x = -Math.sin(this.walkPhase) * swing * 0.8;
          this.player.rightArm.rotation.x = Math.sin(this.walkPhase) * swing * 0.8;
          this.player.body.position.y = 0.78 + Math.abs(Math.sin(this.walkPhase)) * 0.05;

          if (this.isGrounded) soundFX.footstep(sprinting);
        } else {
          this.player.leftLeg.rotation.x = THREE.MathUtils.damp(this.player.leftLeg.rotation.x, 0, 12, dt);
          this.player.rightLeg.rotation.x = THREE.MathUtils.damp(this.player.rightLeg.rotation.x, 0, 12, dt);
          this.player.leftArm.rotation.x = THREE.MathUtils.damp(this.player.leftArm.rotation.x, 0, 12, dt);
          this.player.rightArm.rotation.x = THREE.MathUtils.damp(this.player.rightArm.rotation.x, 0, 12, dt);
          this.player.body.position.y = 0.78 + Math.sin(this.elapsed * 2.2) * 0.015;
        }

        // Resolve horizontal collisions first, then snap/fall to smooth floor height (stairs!)
        this.resolveCollisions(this.playerPos);
        const floorY = getWorldFloorHeight(this.playerPos.x, this.playerPos.z);

        if (this.isGrounded) {
          this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, floorY, 22, dt);
          this.coyoteTimer = 0.1;
        } else {
          this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
          this.playerVelY -= GRAVITY * dt;
          this.playerPos.y += this.playerVelY * dt;
          if (this.playerPos.y <= floorY) {
            this.playerPos.y = floorY;
            this.playerVelY = 0;
            this.isGrounded = true;
            soundFX.land();
            this.spawnBurst(this.playerPos, 0xe7e5e4, 4, 0.8);
          }
        }
      }

      this.player.group.position.copy(this.playerPos);
      this.player.group.rotation.y = this.playerYaw;
      this.player.shadow.position.y = Math.max(0.015, getWorldFloorHeight(this.playerPos.x, this.playerPos.z) - this.playerPos.y + 0.015);

      this.updateZoneMissionProgress();

      this.closestInteractable = this.findClosestInteractable();
      if (this.closestInteractable) {
        store.setNearbyPrompt({
          id: this.closestInteractable.id,
          label: this.closestInteractable.label,
          hint: this.closestInteractable.hint,
          keyLabel: 'E',
          distance: this.playerPos.distanceTo(this.closestInteractable.position),
        });
      } else {
        store.setNearbyPrompt(null);
      }

      if (now - this.lastSnapshotTime > 160) {
        this.lastSnapshotTime = now;
        store.setPlayerSnapshot(this.playerPos.x, this.playerPos.z, this.playerYaw);
      }

      this.updateCameraGameplay(dt);
    } else if (store.screen === 'title' || store.screen === 'charSelect') {
      this.updateLighting(520);
      this.updateCameraTitle();
    } else {
      this.updateCameraGameplay(dt);
    }

    // Update particle bursts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      } else {
        p.mesh.position.addScaledVector(p.vel, dt);
        p.vel.y -= 4.2 * dt;
        const alpha = 1 - p.life / p.maxLife;
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = alpha;
        p.mesh.scale.setScalar(0.7 + alpha * 0.6);
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) this.scheduleAfterDraw();
    else this.frameId = requestAnimationFrame(this.tick);
  };

  private scheduleAfterDraw() {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      this.frameId = window.setTimeout(this.tick, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(this.tick, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public dispose() {
    this.disposed = true;
    this.releasePointerLockSafe();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.handlePointerDown);
    el.removeEventListener('webglcontextlost', this.handleContextLost);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.renderer.dispose();
    if (el.parentNode) el.parentNode.removeChild(el);
  }
}
