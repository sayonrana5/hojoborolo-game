import * as THREE from 'three';
import {
  ArticulatedCharacter,
  createAcousticGuitar,
  createCampusTree,
  createCeilingFan,
  createHostelBed,
  createMaggiStation,
  createSteelAlmirah,
  createStudentCharacter,
  createStudyDesk,
  createWaterCooler,
} from './models';
import { buildCollegeCampus, CampusBuildResult } from './campusWorld';
import {
  createAlarmScreenTexture,
  createCorridorFloorTexture,
  createHostelWallTexture,
  createLaptopScreenTexture,
  createNoticeBoardTexture,
  createPosterTexture,
  createSignTexture,
  createTerrazzoFloorTexture,
  createWoodTexture,
} from './textures';

export interface AABBCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  active: boolean;
}

export interface InteractableObject {
  id: string;
  label: string;
  hint: string;
  position: THREE.Vector3;
  radius: number;
  marker?: THREE.Mesh;
  active: boolean;
}

export interface BuiltWorld {
  root: THREE.Group;
  colliders: AABBCollider[];
  interactables: InteractableObject[];
  doorPivot: THREE.Group;
  doorCollider: AABBCollider;
  playerBed: { messyBlanket: THREE.Group; neatBlanket: THREE.Group };
  laptopScreenMat: THREE.MeshStandardMaterial;
  laptopFixedTex: THREE.CanvasTexture;
  laptopBuggyTex: THREE.CanvasTexture;
  notesMesh: THREE.Group;
  idCardMesh: THREE.Group;
  alarmScreenMat: THREE.MeshStandardMaterial;
  alarmOffTex: THREE.CanvasTexture;
  alarmOnTex: THREE.CanvasTexture;
  alarmPhoneMesh: THREE.Mesh;
  laundryPile: THREE.Group;
  ceilingFans: THREE.Object3D[];
  rajuChar: ArticulatedCharacter;
  wardenChar: ArticulatedCharacter;
  curtains: THREE.Mesh[];
  steamOrigin: THREE.Vector3;
  exitBeacon: THREE.Mesh;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  roomLight: THREE.PointLight;
  corridorLight: THREE.PointLight;
  campus: CampusBuildResult;
}

function makeBoxCollider(id: string, cx: number, cz: number, w: number, d: number, active = true): AABBCollider {
  return {
    id,
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    active,
  };
}

function makeInteractMarker(x: number, y: number, z: number, color = 0xf59e0b): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.9,
  });
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mat);
  diamond.position.set(x, y, z);
  diamond.userData.baseY = y;
  return diamond;
}

export function buildHostelWorld(): BuiltWorld {
  const root = new THREE.Group();
  const colliders: AABBCollider[] = [];
  const interactables: InteractableObject[] = [];
  const ceilingFans: THREE.Object3D[] = [];
  const curtains: THREE.Mesh[] = [];

  const WALL_H = 4.1;
  const ROOM_MIN_X = -4.4;
  const ROOM_MAX_X = 4.4;
  const ROOM_MIN_Z = -4.0;
  const ROOM_MAX_Z = 4.0;

  const CORR_MIN_X = -13.0;
  const CORR_MAX_X = 13.0;
  const CORR_MIN_Z = -7.8;
  const CORR_MAX_Z = -4.0;

  // Shared materials
  const roomWallMat = new THREE.MeshStandardMaterial({
    map: createHostelWallTexture(2.5, '#4b8681'),
    roughness: 0.88,
    metalness: 0.0,
  });
  const corrWallMat = new THREE.MeshStandardMaterial({
    map: createHostelWallTexture(4, '#6b7e76'),
    roughness: 0.9,
    metalness: 0.0,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe4,
    roughness: 0.92,
  });
  const doorWoodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#784421', '#4b2810'),
    roughness: 0.62,
    metalness: 0.05,
  });

  // ------------------------------------------------------------------
  // 1. FLOORS & CEILINGS
  // ------------------------------------------------------------------
  const roomFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_MAX_X - ROOM_MIN_X, ROOM_MAX_Z - ROOM_MIN_Z),
    new THREE.MeshStandardMaterial({
      map: createTerrazzoFloorTexture(5, 5),
      roughness: 0.55,
      metalness: 0.04,
    })
  );
  roomFloor.rotation.x = -Math.PI / 2;
  roomFloor.position.set(0, 0, 0);
  roomFloor.receiveShadow = true;
  root.add(roomFloor);

  // Cozy Indian dhurrie rug in center of Room 204
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.02, 1.85),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.96 })
  );
  rug.position.set(0, 0.01, 0.1);
  rug.receiveShadow = true;
  root.add(rug);
  const rugStripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.022, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.96 })
  );
  rugStripe.position.set(0, 0.011, 0.1);
  rugStripe.receiveShadow = true;
  root.add(rugStripe);
  const rugInner = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.024, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.96 })
  );
  rugInner.position.set(0, 0.012, 0.1);
  rugInner.receiveShadow = true;
  root.add(rugInner);

  // Hostel Corridor floor
  const corrFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(CORR_MAX_X - CORR_MIN_X, CORR_MAX_Z - CORR_MIN_Z),
    new THREE.MeshStandardMaterial({
      map: createCorridorFloorTexture(11, 2),
      roughness: 0.65,
      metalness: 0.05,
    })
  );
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(0, 0.002, (CORR_MIN_Z + CORR_MAX_Z) / 2);
  corrFloor.receiveShadow = true;
  root.add(corrFloor);

  // Ceilings
  const roomCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_MAX_X - ROOM_MIN_X + 0.4, ROOM_MAX_Z - ROOM_MIN_Z + 0.4),
    ceilingMat
  );
  roomCeiling.rotation.x = Math.PI / 2;
  roomCeiling.position.set(0, WALL_H, 0);
  root.add(roomCeiling);

  const corrCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(CORR_MAX_X - CORR_MIN_X + 0.4, CORR_MAX_Z - CORR_MIN_Z + 0.4),
    ceilingMat
  );
  corrCeiling.rotation.x = Math.PI / 2;
  corrCeiling.position.set(0, WALL_H, (CORR_MIN_Z + CORR_MAX_Z) / 2);
  root.add(corrCeiling);

  // Balcony slab
  const balconySlab = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.2, 1.85),
    new THREE.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.78 })
  );
  balconySlab.position.set(0, -0.09, 4.92);
  balconySlab.receiveShadow = true;
  root.add(balconySlab);

  // ------------------------------------------------------------------
  // 2. WALLS & BOUNDARY COLLIDERS
  // ------------------------------------------------------------------
  const addWall = (
    id: string,
    cx: number,
    cz: number,
    w: number,
    d: number,
    mat: THREE.Material = roomWallMat,
    h = WALL_H,
    yBase = 0
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(cx, yBase + h / 2, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    if (yBase < 1.2) {
      colliders.push(makeBoxCollider(id, cx, cz, w, d, true));
    }
    return mesh;
  };

  // Room 204 West & East walls
  addWall('room_west', ROOM_MIN_X - 0.1, 0, 0.2, 8.2, roomWallMat);
  addWall('room_east', ROOM_MAX_X + 0.1, 0, 0.2, 8.2, roomWallMat);

  // Room 204 North wall split by doorway x ∈ [-0.85, 0.85]
  addWall('room_north_l', -2.675, ROOM_MIN_Z, 3.65, 0.22, roomWallMat);
  addWall('room_north_r', 2.675, ROOM_MIN_Z, 3.65, 0.22, roomWallMat);
  // Header above door
  addWall('room_north_hdr', 0, ROOM_MIN_Z, 1.72, 0.22, roomWallMat, WALL_H - 2.35, 2.35);

  // Room 204 South wall split by Balcony opening x ∈ [-2.0, 2.0]
  addWall('room_south_l', -3.25, ROOM_MAX_Z, 2.5, 0.22, roomWallMat);
  addWall('room_south_r', 3.25, ROOM_MAX_Z, 2.5, 0.22, roomWallMat);
  addWall('room_south_hdr', 0, ROOM_MAX_Z, 4.0, 0.22, roomWallMat, WALL_H - 2.65, 2.65);

  // Balcony Wrought Iron Railing
  const railMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.78 });
  const balBackRail = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.08, 0.08), railMat);
  balBackRail.position.set(0, 1.05, 5.75);
  root.add(balBackRail);
  for (let rx = -2.8; rx <= 2.81; rx += 0.35) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 6), railMat);
    bar.position.set(rx, 0.525, 5.75);
    root.add(bar);
  }
  colliders.push(makeBoxCollider('balcony_back', 0, 5.82, 5.9, 0.2));
  colliders.push(makeBoxCollider('balcony_left', -2.9, 4.9, 0.2, 1.9));
  colliders.push(makeBoxCollider('balcony_right', 2.9, 4.9, 0.2, 1.9));

  // Swaying sheer balcony curtains
  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.9,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
  [-1.85, 1.85].forEach((cx) => {
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 2.65, 4, 8), curtainMat);
    curtain.position.set(cx, 1.32, 3.82);
    curtains.push(curtain);
    root.add(curtain);
  });

  // Corridor South Wall extensions (outside Rooms 203 & 205)
  addWall('corr_south_l', -8.8, CORR_MAX_Z, 8.6, 0.22, corrWallMat);
  addWall('corr_south_r', 8.8, CORR_MAX_Z, 8.6, 0.22, corrWallMat);

  // Corridor North Wall with sunlit arched colonnade parapet
  addWall('corr_north_low', 0, CORR_MIN_Z, 26.2, 0.22, corrWallMat, 1.15, 0);
  addWall('corr_north_top', 0, CORR_MIN_Z, 26.2, 0.22, corrWallMat, 1.0, 3.1);
  // Pillars along north corridor edge
  [-12.5, -8.5, -4.5, -0.5, 3.5, 7.5, 11.5].forEach((px, i) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.0, 0.34), corrWallMat);
    pillar.position.set(px, 2.12, CORR_MIN_Z);
    pillar.castShadow = true;
    root.add(pillar);
    if (i === 0) {
      // Decorative railing bars along corridor open window
      const railBar = new THREE.Mesh(new THREE.BoxGeometry(25.6, 0.05, 0.05), railMat);
      railBar.position.set(0, 1.55, CORR_MIN_Z);
      root.add(railBar);
    }
  });

  // Corridor West Wall
  addWall('corr_west', CORR_MIN_X, -5.9, 0.24, 4.0, corrWallMat);
  // Corridor East Wall stays OPEN so player physically walks down the staircase to the College Campus!
  const eastHeader = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 4.0), corrWallMat);
  eastHeader.position.set(CORR_MAX_X, WALL_H - 0.5, -5.9);
  root.add(eastHeader);

  // ------------------------------------------------------------------
  // 3. HOSTEL ROOM 204 DOOR (Animated Hinged)
  // ------------------------------------------------------------------
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.82, 0, ROOM_MIN_Z);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.32, 0.09), doorWoodMat);
  doorLeaf.position.set(0.81, 1.16, 0);
  doorLeaf.castShadow = true;
  doorPivot.add(doorLeaf);

  // Door handle brass
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });
  [-0.08, 0.08].forEach((hz) => {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), handleMat);
    knob.position.set(1.42, 1.05, hz);
    doorPivot.add(knob);
  });
  root.add(doorPivot);

  const doorCollider = makeBoxCollider('room_204_door', 0, ROOM_MIN_Z, 1.65, 0.28, true);
  colliders.push(doorCollider);

  // Door plate "204" facing corridor
  const plate204 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.26),
    new THREE.MeshStandardMaterial({ map: createSignTexture('204', 'HOSTEL BLOCK B', '#134e4a', '#fde68a'), roughness: 0.4 })
  );
  plate204.position.set(0, 2.55, ROOM_MIN_Z - 0.14);
  plate204.rotation.y = Math.PI;
  root.add(plate204);

  // Door interior plate
  const plateIn = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.26),
    new THREE.MeshStandardMaterial({ map: createSignTexture('TO HALL', 'PRESS E', '#1e293b', '#fcd34d'), roughness: 0.4 })
  );
  plateIn.position.set(0, 2.55, ROOM_MIN_Z + 0.14);
  root.add(plateIn);

  // ------------------------------------------------------------------
  // 4. ROOM 204 FURNITURE & INTERACTIVE PROPS
  // ------------------------------------------------------------------
  // Player Bed A (West wall, teal checked sheet)
  const playerBed = createHostelBed('#0f766e', '#99f6e4');
  playerBed.group.position.set(-3.35, 0, -1.65);
  root.add(playerBed.group);
  colliders.push(makeBoxCollider('bed_player', -3.35, -1.65, 1.18, 2.12));

  // Raju's Bed B (East wall, maroon checked sheet)
  const rajuBed = createHostelBed('#9f1239', '#fecdd3');
  rajuBed.group.position.set(3.35, 0, -1.65);
  root.add(rajuBed.group);
  colliders.push(makeBoxCollider('bed_raju', 3.35, -1.65, 1.18, 2.12));

  // Bedside Stool + Alarm Phone
  const stool = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.56, 0.56),
    new THREE.MeshStandardMaterial({ map: createWoodTexture('#7f5539', '#4a301e'), roughness: 0.65 })
  );
  stool.position.set(-2.22, 0.28, -2.55);
  stool.castShadow = true;
  root.add(stool);
  colliders.push(makeBoxCollider('stool_alarm', -2.22, -2.55, 0.58, 0.58));

  const alarmOnTex = createAlarmScreenTexture(true);
  const alarmOffTex = createAlarmScreenTexture(false);
  const alarmScreenMat = new THREE.MeshStandardMaterial({
    map: alarmOnTex,
    emissiveMap: alarmOnTex,
    emissive: new THREE.Color(0xff4444),
    emissiveIntensity: 0.85,
  });
  const alarmPhoneMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.24), alarmScreenMat);
  alarmPhoneMesh.position.set(-2.22, 0.58, -2.55);
  alarmPhoneMesh.rotation.y = 0.2;
  root.add(alarmPhoneMesh);

  // Steel Godrej Almirah
  const almirah = createSteelAlmirah();
  almirah.position.set(-3.98, 0, 2.05);
  almirah.rotation.y = Math.PI / 2;
  root.add(almirah);
  colliders.push(makeBoxCollider('almirah', -3.98, 2.05, 0.66, 1.25));

  // Study Desk (East-South wall, rotated so laptop faces -X room center)
  const studyDesk = createStudyDesk();
  studyDesk.group.position.set(3.85, 0, 1.85);
  studyDesk.group.rotation.y = -Math.PI / 2;
  root.add(studyDesk.group);
  colliders.push(makeBoxCollider('study_desk', 3.82, 1.85, 0.92, 1.72));

  const laptopBuggyTex = createLaptopScreenTexture(false);
  const laptopFixedTex = createLaptopScreenTexture(true);
  studyDesk.laptopScreenMat.map = laptopBuggyTex;
  studyDesk.laptopScreenMat.emissiveMap = laptopBuggyTex;

  // Maggi Kettle Station (South-East)
  const maggiStation = createMaggiStation();
  maggiStation.position.set(3.0, 0, 3.45);
  root.add(maggiStation);
  colliders.push(makeBoxCollider('maggi_station', 3.0, 3.45, 0.85, 0.62));

  // Acoustic Guitar leaning near Raju's bed
  const guitar = createAcousticGuitar();
  guitar.position.set(4.1, 0, 0.12);
  guitar.rotation.y = -Math.PI / 2;
  root.add(guitar);

  // Laundry Basket & Messy Clothes Pile (ID Card hides here!)
  const laundryPile = new THREE.Group();
  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.26, 0.56, 14),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72 })
  );
  basket.position.set(-2.95, 0.28, 3.45);
  basket.castShadow = true;
  root.add(basket);
  colliders.push(makeBoxCollider('laundry_basket', -2.95, 3.45, 0.62, 0.62));

  const shirtColors = [0xef4444, 0xfacc15, 0x3b82f6];
  shirtColors.forEach((sc, i) => {
    const garment = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.08, 0.28),
      new THREE.MeshStandardMaterial({ color: sc, roughness: 0.95 })
    );
    garment.position.set(-2.35 + i * 0.16, 0.045 + (i % 2) * 0.04, 3.15 + (i % 2) * 0.24);
    garment.rotation.y = i * 0.65;
    garment.castShadow = true;
    laundryPile.add(garment);
  });
  root.add(laundryPile);

  // Glowing misplaced College ID Card on floor near laundry
  const idCardMesh = new THREE.Group();
  const card = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.02, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.3 })
  );
  card.position.set(-2.22, 0.12, 2.9);
  card.rotation.y = -0.35;
  idCardMesh.add(card);
  root.add(idCardMesh);

  // Wall Posters inside Room 204
  const poster1 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 1.22),
    new THREE.MeshStandardMaterial({
      map: createPosterTexture('BTECH', 'EAT. CODE.', 'SLEEP. REPEAT.', '#0f172a', '#f59e0b'),
      roughness: 0.75,
    })
  );
  poster1.position.set(-4.38, 2.25, -1.65);
  poster1.rotation.y = Math.PI / 2;
  root.add(poster1);

  const poster2 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 1.22),
    new THREE.MeshStandardMaterial({
      map: createPosterTexture('75%', 'ATTENDANCE', 'IS LOVE · IS LIFE', '#1e1b4b', '#38bdf8'),
      roughness: 0.75,
    })
  );
  poster2.position.set(4.38, 2.25, 1.85);
  poster2.rotation.y = -Math.PI / 2;
  root.add(poster2);

  // Room Ceiling Fan
  const roomFan = createCeilingFan();
  roomFan.position.set(0, WALL_H, -0.2);
  root.add(roomFan);
  const fanSpinner = roomFan.getObjectByName('fanSpinner');
  if (fanSpinner) ceilingFans.push(fanSpinner);

  // ------------------------------------------------------------------
  // 5. CORRIDOR PROPS & DOORS
  // ------------------------------------------------------------------
  const makeNeighborDoor = (x: number, num: string, sub: string, color: string) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.32, 0.12), doorWoodMat);
    door.position.set(x, 1.16, CORR_MAX_Z - 0.12);
    root.add(door);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.26),
      new THREE.MeshStandardMaterial({ map: createSignTexture(num, sub, color, '#fef3c7'), roughness: 0.45 })
    );
    sign.position.set(x, 2.55, CORR_MAX_Z - 0.14);
    sign.rotation.y = Math.PI;
    root.add(sign);
  };
  makeNeighborDoor(-7.5, '203', 'BUNTY', '#3730a3');
  makeNeighborDoor(7.5, '205', 'ANKIT · DJ', '#7c2d12');

  // Slippers outside Room 203
  [-7.2, -7.0].forEach((sx, i) => {
    const slipper = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.04, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.85 })
    );
    slipper.position.set(sx, 0.02, -4.35 + i * 0.04);
    slipper.rotation.y = i === 0 ? 0.18 : -0.25;
    root.add(slipper);
  });

  // Cork Notice Board on Corridor North Wall
  const noticeFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 1.25, 0.08),
    doorWoodMat
  );
  noticeFrame.position.set(-3.8, 1.85, CORR_MIN_Z + 0.15);
  root.add(noticeFrame);

  const noticeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 1.12),
    new THREE.MeshStandardMaterial({ map: createNoticeBoardTexture(), roughness: 0.8 })
  );
  noticeFace.position.set(-3.8, 1.85, CORR_MIN_Z + 0.2);
  root.add(noticeFace);

  // Stainless Water Cooler in Corridor
  const cooler = createWaterCooler();
  cooler.position.set(3.8, 0, CORR_MIN_Z + 0.48);
  root.add(cooler);
  colliders.push(makeBoxCollider('water_cooler', 3.8, CORR_MIN_Z + 0.48, 0.82, 0.72));

  // Common Washroom sign on West side
  const washroomSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.36),
    new THREE.MeshStandardMaterial({ map: createSignTexture('WASHROOM', 'COMMON BATH', '#0c4a6e', '#e0f2fe') })
  );
  washroomSign.position.set(-12.82, 2.35, -5.9);
  washroomSign.rotation.y = Math.PI / 2;
  root.add(washroomSign);

  const washroomDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.25, 1.3), new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.48 }));
  washroomDoor.position.set(-12.84, 1.125, -5.9);
  root.add(washroomDoor);

  // East Stairwell Signage ("↓ STAIRS → COLLEGE GATE")
  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.68),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('↓ STAIRS', 'TO COLLEGE GATE & LH-101', '#065f46', '#fef08a'),
      emissive: new THREE.Color(0x065f46),
      emissiveIntensity: 0.4,
    })
  );
  exitSign.position.set(12.82, 3.05, -5.9);
  exitSign.rotation.y = -Math.PI / 2;
  root.add(exitSign);

  const exitBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 28),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  );
  exitBeacon.rotation.x = -Math.PI / 2;
  exitBeacon.position.set(12.2, 0.025, -5.9);
  root.add(exitBeacon);

  // Corridor ceiling fans
  [-6.5, 6.5].forEach((fx) => {
    const cf = createCeilingFan();
    cf.position.set(fx, WALL_H, -5.9);
    root.add(cf);
    const sp = cf.getObjectByName('fanSpinner');
    if (sp) ceilingFans.push(sp);
  });

  // ------------------------------------------------------------------
  // 6. NPCS (ROOMMATE RAJU & WARDEN SHARMA)
  // ------------------------------------------------------------------
  const rajuChar = createStudentCharacter({
    shirtColor: 0xe11d48,
    pantsColor: 0x334155,
    skinColor: 0xcf936a,
    hairColor: 0x18181b,
    shoeColor: 0xfef3c7,
  });
  rajuChar.group.position.set(2.38, 0, -1.55);
  rajuChar.group.rotation.y = -Math.PI / 2;
  root.add(rajuChar.group);

  const wardenChar = createStudentCharacter({
    shirtColor: 0xd6d3d1,
    pantsColor: 0x57534e,
    skinColor: 0xc28a62,
    hairColor: 0x3f3f46,
    shoeColor: 0x1c1917,
    hasGlasses: true,
    hasMustache: true,
  });
  wardenChar.group.position.set(1.5, 0, -5.65);
  wardenChar.group.rotation.y = -Math.PI / 2;
  root.add(wardenChar.group);

  // ------------------------------------------------------------------
  // 7. CONNECTED EXPLORABLE COLLEGE CAMPUS (Stairs -> Road -> Gate -> Classroom 101)
  // ------------------------------------------------------------------
  const campus = buildCollegeCampus(colliders, interactables);
  root.add(campus.group);

  // Courtyard trees seen straight out from Hostel Balcony (+Z)
  const balconyTrees: [number, number, number][] = [
    [-8, 12, 1.3],
    [9, 13, 1.2],
    [-14, 24, 1.5],
    [16, 22, 1.4],
    [-9, -18, 1.4],
    [2, -21, 1.55],
    [13, -17, 1.35],
    [-19, -14, 1.25],
  ];
  balconyTrees.forEach(([tx, tz, ts]) => {
    const t = createCampusTree(ts);
    t.position.set(tx, -3.6, tz);
    root.add(t);
  });

  // ------------------------------------------------------------------
  // 8. INTERACTABLES WITH FLOATING MARKERS
  // ------------------------------------------------------------------
  const addInteractable = (
    id: string,
    label: string,
    hint: string,
    x: number,
    y: number,
    z: number,
    radius: number,
    markerY?: number,
    markerColor = 0xf59e0b
  ) => {
    const marker = markerY !== undefined ? makeInteractMarker(x, markerY, z, markerColor) : undefined;
    if (marker) root.add(marker);
    interactables.push({
      id,
      label,
      hint,
      position: new THREE.Vector3(x, y, z),
      radius,
      marker,
      active: true,
    });
  };

  addInteractable('alarm', 'Stop Screaming Alarm', 'Kill the 8 AM wake-up call', -2.22, 0.6, -2.55, 1.75, 1.25, 0xef4444);
  addInteractable('bed', 'Make Your Bed', 'Tidy up before Warden inspection', -3.05, 0.7, -1.65, 2.0, 1.55, 0x14b8a6);
  addInteractable('id_card', 'Pick Up ID Card', 'Hidden beside messy clothes', -2.22, 0.3, 2.9, 1.75, 0.78, 0xfacc15);
  addInteractable('study_desk', 'Study Desk & Laptop', 'Pack notes or debug main.c', 3.35, 0.9, 1.85, 2.0, 1.65, 0x38bdf8);
  addInteractable('raju', 'Talk to Raju', 'Lazy roommate · Bed B', 2.38, 1.0, -1.55, 2.1, 2.25, 0xfb7185);
  addInteractable('maggi', 'Electric Kettle (Maggi)', 'Quick energy boost (+Energy)', 3.0, 0.8, 3.45, 1.75, 1.4, 0xfacc15);
  addInteractable('almirah', 'Search Steel Almirah', 'Check winter jacket pocket', -3.65, 1.2, 2.05, 1.75, 2.5, 0x94a3b8);
  addInteractable('guitar', 'Play Acoustic Guitar', 'Strum a chord (-Stress)', 3.9, 0.8, 0.12, 1.65, 1.55, 0xd97706);
  addInteractable('laundry', 'Dump Dirty Clothes', 'Tidy the hostel floor', -2.95, 0.6, 3.45, 1.6);
  addInteractable('balcony', 'Hostel Balcony View', 'Breathe morning campus air', 0, 1.0, 5.1, 1.9, 1.6, 0x34d399);
  addInteractable('room_door', 'Open Room 204 Door', 'Step out to Hostel Corridor', 0, 1.1, -3.9, 2.15, 2.0, 0xf59e0b);

  // Corridor interactables
  addInteractable('water_cooler', 'Refill Water Bottle', 'Ice-cold hostel cooler', 3.8, 1.0, -6.9, 2.0, 1.9, 0x38bdf8);
  addInteractable('notice_board', 'Read Notice Board', 'Official Block B circulars', -3.8, 1.4, -7.2, 2.2, 2.8, 0xfacc15);
  addInteractable('warden', 'Talk to Warden Sharma', 'Watch out for kettle rules!', 1.5, 1.1, -5.65, 2.2, 2.25, 0xf97316);
  addInteractable('neighbor_203', 'Knock Room 203 (Bunty)', 'Probably wants your PDF', -7.5, 1.1, -4.4, 1.9);
  addInteractable('neighbor_205', 'Knock Room 205 (Ankit)', 'Check the speaker jam', 7.5, 1.1, -4.4, 1.9);
  addInteractable('washroom', 'Common Washroom', 'Quick splash of cold water', -12.3, 1.1, -5.9, 2.0);

  // ------------------------------------------------------------------
  // 9. WARM / COOL LIGHTING RIG
  // ------------------------------------------------------------------
  const hemiLight = new THREE.HemisphereLight(0xbfdfff, 0x8d6e63, 0.85);
  hemiLight.position.set(0, 18, 0);
  root.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d0, 1.75);
  sunLight.position.set(14, 18, 16);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 55;
  const d = 16;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  root.add(sunLight);

  const roomLight = new THREE.PointLight(0xffe9c7, 2.4, 16, 1.4);
  roomLight.position.set(0, 3.3, 0.2);
  root.add(roomLight);

  const corridorLight = new THREE.PointLight(0xf1f5f9, 2.1, 24, 1.2);
  corridorLight.position.set(0, 3.3, -5.9);
  root.add(corridorLight);

  return {
    root,
    colliders,
    interactables,
    doorPivot,
    doorCollider,
    playerBed,
    laptopScreenMat: studyDesk.laptopScreenMat,
    laptopFixedTex,
    laptopBuggyTex,
    notesMesh: studyDesk.notesMesh,
    idCardMesh,
    alarmScreenMat,
    alarmOffTex,
    alarmOnTex,
    alarmPhoneMesh,
    laundryPile,
    ceilingFans,
    rajuChar,
    wardenChar,
    curtains,
    steamOrigin: new THREE.Vector3(2.86, 0.84, 3.45),
    exitBeacon,
    sunLight,
    hemiLight,
    roomLight,
    corridorLight,
    campus,
  };
}
