import * as THREE from 'three';
import {
  ArticulatedCharacter,
  createCampusTree,
  createCeilingFan,
  createStudentCharacter,
} from './models';
import {
  createBlackboardTexture,
  createBrickFacadeTexture,
  createCanteenMenuTexture,
  createGrassTexture,
  createHostelWallTexture,
  createNoticeBoardTexture,
  createPaverTexture,
  createRoadTexture,
  createSignTexture,
  createTerrazzoFloorTexture,
  createWoodTexture,
} from './textures';
import { AABBCollider, InteractableObject } from './world';

export const GROUND_Y = -3.6;

/** Continuous floor height across Hostel (y=0), Descending Staircase (x:13..22), and Outdoor Campus/Academic Block (y=-3.6) */
export function getWorldFloorHeight(x: number, z: number): number {
  // Hostel Room 204, Balcony, Corridor
  if (x <= 13.0) {
    return 0;
  }
  // Wide east staircase descending smoothly from corridor (x=13, y=0) to campus road (x=22, y=-3.6)
  if (x > 13.0 && x < 22.0 && z >= -7.8 && z <= -4.0) {
    const t = (x - 13.0) / 9.0;
    return THREE.MathUtils.lerp(0, GROUND_Y, THREE.MathUtils.clamp(t, 0, 1));
  }
  return GROUND_Y;
}

export interface AnimatedClassroomNPC {
  id: string;
  char: ArticulatedCharacter;
  role: 'sleepy' | 'topper' | 'gamer' | 'funny' | 'cr' | 'helpful' | 'backbench' | 'notes';
  phaseOffset: number;
}

export interface CampusBuildResult {
  group: THREE.Group;
  classroomDoorPivot: THREE.Group;
  classroomDoorCollider: AABBCollider;
  profChar: ArticulatedCharacter;
  classroomNPCs: AnimatedClassroomNPC[];
  classroomFans: THREE.Object3D[];
  fountainWater: THREE.Mesh;
  seatAnchor: THREE.Vector3;
  navBeacon: THREE.Mesh;
}

function addBoxCollider(
  colliders: AABBCollider[],
  id: string,
  cx: number,
  cz: number,
  w: number,
  d: number,
  active = true
): AABBCollider {
  const c = { id, minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, active };
  colliders.push(c);
  return c;
}

function makeMarker(x: number, y: number, z: number, color = 0xf59e0b): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 });
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat);
  m.position.set(x, y, z);
  m.userData.baseY = y;
  return m;
}

function makeStudentBench(woodMat: THREE.Material, metalMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  // Desk top
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 2.3), woodMat);
  deskTop.position.set(0.22, 0.76, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  g.add(deskTop);
  // Modesty panel
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 2.2), woodMat);
  panel.position.set(0.45, 0.56, 0);
  g.add(panel);
  // Seat plank (behind desk toward -X so students face +X blackboard!)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 2.3), woodMat);
  seat.position.set(-0.34, 0.45, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);
  // Backrest
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 2.3), woodMat);
  back.position.set(-0.52, 0.72, 0);
  g.add(back);
  // Steel leg frames
  [-0.95, 0.95].forEach((lz) => {
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.06), metalMat);
    leg1.position.set(0.42, 0.38, lz);
    g.add(leg1);
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.06), metalMat);
    leg2.position.set(-0.38, 0.225, lz);
    g.add(leg2);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.045, 0.045), metalMat);
    bar.position.set(0.02, 0.14, lz);
    g.add(bar);
  });
  return g;
}

export function buildCollegeCampus(
  colliders: AABBCollider[],
  interactables: InteractableObject[]
): CampusBuildResult {
  const group = new THREE.Group();
  const classroomNPCs: AnimatedClassroomNPC[] = [];
  const classroomFans: THREE.Object3D[] = [];

  const brickMat = new THREE.MeshStandardMaterial({
    map: createBrickFacadeTexture(3, 2),
    roughness: 0.85,
  });
  const creamWallMat = new THREE.MeshStandardMaterial({
    map: createHostelWallTexture(3, '#4b6b63'),
    roughness: 0.88,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#8a5a32', '#523219'),
    roughness: 0.62,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.75,
  });
  const paverMat = new THREE.MeshStandardMaterial({
    map: createPaverTexture(10, 10),
    roughness: 0.85,
  });

  const addInteract = (
    id: string,
    label: string,
    hint: string,
    x: number,
    y: number,
    z: number,
    radius: number,
    markerY?: number,
    color = 0xf59e0b
  ) => {
    const marker = markerY !== undefined ? makeMarker(x, markerY, z, color) : undefined;
    if (marker) group.add(marker);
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

  // ------------------------------------------------------------------
  // 1. LARGE GROUND LAWN & MAIN ROAD (y = -3.6)
  // ------------------------------------------------------------------
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 220),
    new THREE.MeshStandardMaterial({ map: createGrassTexture(28, 26), roughness: 0.96 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(48, GROUND_Y - 0.02, -6);
  grass.receiveShadow = true;
  group.add(grass);

  // Main campus road from Hostel Entrance (x=21) straight to College Gate (x=47)
  const mainRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 9.2),
    new THREE.MeshStandardMaterial({ map: createRoadTexture(5), roughness: 0.92 })
  );
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(34, GROUND_Y + 0.01, -6.0);
  mainRoad.receiveShadow = true;
  group.add(mainRoad);

  // Paved central campus courtyard plaza (x=46..72, z=-30..18)
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(32, 46), paverMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(62, GROUND_Y + 0.008, -6);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Main walkway strip leading straight from gate to Academic Block A
  const walkway = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 5.2),
    new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.8 })
  );
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(57.5, GROUND_Y + 0.02, -6.0);
  walkway.receiveShadow = true;
  group.add(walkway);

  // ------------------------------------------------------------------
  // 2. DESCENDING HOSTEL STAIRCASE (x: 13 → 22, y: 0 → -3.6)
  // ------------------------------------------------------------------
  const numSteps = 18;
  const stepLen = 9.0 / numSteps;
  const stepDrop = Math.abs(GROUND_Y) / numSteps;
  const stairMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.72 });
  for (let i = 0; i < numSteps; i++) {
    const sx = 13.0 + stepLen * (i + 0.5);
    const sy = -stepDrop * (i + 1);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(stepLen + 0.04, stepDrop * (numSteps - i), 3.6), stairMat);
    tread.position.set(sx, sy - (stepDrop * (numSteps - i)) / 2 + stepDrop, -5.9);
    tread.receiveShadow = true;
    tread.castShadow = true;
    group.add(tread);
  }

  // Staircase side parapet walls & railings
  [-7.85, -3.95].forEach((sz, idx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.6, 0.25), brickMat);
    sideWall.position.set(17.5, -1.6, sz);
    group.add(sideWall);
    addBoxCollider(colliders, `stair_rail_${idx}`, 17.5, sz, 9.2, 0.3);
  });

  // Hostel Entrance Portico Roof at bottom of stairs (x = 22..25.5)
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.35, 6.4), brickMat);
  porticoRoof.position.set(23.5, GROUND_Y + 3.6, -5.9);
  porticoRoof.castShadow = true;
  group.add(porticoRoof);
  [-8.6, -3.2].forEach((pz) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.6, 10), creamWallMat);
    col.position.set(25.1, GROUND_Y + 1.8, pz);
    col.castShadow = true;
    group.add(col);
  });
  const hostelSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.0),
    new THREE.MeshStandardMaterial({ map: createSignTexture('HOSTEL BLOCK B', 'EXIT → COLLEGE GATE', '#134e4a', '#fde68a') })
  );
  hostelSign.position.set(25.55, GROUND_Y + 3.6, -5.9);
  hostelSign.rotation.y = Math.PI / 2;
  group.add(hostelSign);

  // Roadside Hostel exterior facade wrapping back around Room 204/Corridor
  const hostelExtWall = new THREE.Mesh(new THREE.BoxGeometry(14, 7.6, 0.4), brickMat);
  hostelExtWall.position.set(6.0, 0.2, -8.15);
  group.add(hostelExtWall);

  // Streetlamps & Directional signposts along main road
  const addLampPost = (x: number, z: number) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.4, 8), metalMat);
    pole.position.set(x, GROUND_Y + 2.2, z);
    pole.castShadow = true;
    group.add(pole);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
    );
    bulb.position.set(x, GROUND_Y + 4.45, z);
    group.add(bulb);
  };
  addLampPost(28, -1.6);
  addLampPost(36, -10.4);
  addLampPost(42, -1.6);
  addLampPost(55, -2.2);
  addLampPost(63, -9.8);

  // Directional Signboard on road
  const roadSignPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 8), metalMat);
  roadSignPost.position.set(31.5, GROUND_Y + 1.2, -1.9);
  group.add(roadSignPost);
  const roadSignBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.72, 0.12),
    new THREE.MeshStandardMaterial({ map: createSignTexture('COLLEGE GATE →', 'ACADEMIC BLOCK · LH-101', '#1e3a8a', '#fef08a') })
  );
  roadSignBoard.position.set(31.5, GROUND_Y + 2.3, -1.9);
  group.add(roadSignBoard);

  // Trees lining the main road & campus perimeter
  const roadTrees: [number, number, number][] = [
    [27, -14.5, 1.35],
    [35, 3.0, 1.4],
    [41, -15.0, 1.25],
    [49, -18.0, 1.45],
    [49, 8.5, 1.35],
    [60, -25.0, 1.5],
    [70, 16.5, 1.3],
    [96, -6.0, 1.6],
    [95, 10.0, 1.4],
    [95, -22.0, 1.5],
  ];
  roadTrees.forEach(([tx, tz, s]) => {
    const t = createCampusTree(s);
    t.position.set(tx, GROUND_Y, tz);
    group.add(t);
  });

  // ------------------------------------------------------------------
  // 3. GRAND COLLEGE MAIN GATE & SECURITY GUARD (x = 46.0)
  // ------------------------------------------------------------------
  [-10.8, -1.2].forEach((gz, idx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.4, 1.4), brickMat);
    pillar.position.set(46.0, GROUND_Y + 2.7, gz);
    pillar.castShadow = true;
    group.add(pillar);
    addBoxCollider(colliders, `gate_pillar_${idx}`, 46.0, gz, 1.5, 1.5);
  });
  // Perimeter low compound walls extending north/south from gate
  const fenceN = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.2, 22), brickMat);
  fenceN.position.set(46.0, GROUND_Y + 1.1, -22.5);
  group.add(fenceN);
  addBoxCollider(colliders, 'fence_north', 46.0, -22.5, 0.8, 22);

  const fenceS = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.2, 20), brickMat);
  fenceS.position.set(46.0, GROUND_Y + 1.1, 9.5);
  group.add(fenceS);
  addBoxCollider(colliders, 'fence_south', 46.0, 9.5, 0.8, 20);

  // Arch header beam over gate
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.35, 11.4), brickMat);
  archBeam.position.set(46.0, GROUND_Y + 5.75, -6.0);
  archBeam.castShadow = true;
  group.add(archBeam);

  const gateSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 1.2),
    new THREE.MeshStandardMaterial({ map: createSignTexture('INSTITUTE OF TECHNOLOGY', 'EST. 1998 · MAIN GATE', '#7c2d12', '#fef3c7') })
  );
  gateSign.position.set(45.32, GROUND_Y + 5.75, -6.0);
  gateSign.rotation.y = -Math.PI / 2;
  group.add(gateSign);

  // Security Cabin + Ramu Kaka NPC
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 2.6), creamWallMat);
  cabin.position.set(47.8, GROUND_Y + 1.4, -1.6);
  cabin.castShadow = true;
  group.add(cabin);
  addBoxCollider(colliders, 'security_cabin', 47.8, -1.6, 2.7, 2.7);

  const guardChar = createStudentCharacter({
    shirtColor: 0x1e40af,
    pantsColor: 0x1e3a8a,
    skinColor: 0xb87f58,
    hairColor: 0x4b5563,
    shoeColor: 0x1c1917,
    hasMustache: true,
  });
  guardChar.group.position.set(47.8, GROUND_Y, -3.55);
  guardChar.group.rotation.y = -Math.PI / 2;
  group.add(guardChar.group);
  addInteract('security_guard', 'Talk to Security Guard', 'ID card check at Main Gate', 47.8, GROUND_Y + 1.2, -3.55, 2.8, GROUND_Y + 2.35, 0x38bdf8);

  // ------------------------------------------------------------------
  // 4. COLLEGE GARDEN & FOUNTAIN (x: 52..65, z: -22..-11)
  // ------------------------------------------------------------------
  const gardenLawn = new THREE.Mesh(
    new THREE.BoxGeometry(12.5, 0.08, 9.5),
    new THREE.MeshStandardMaterial({ map: createGrassTexture(4, 4), roughness: 0.96 })
  );
  gardenLawn.position.set(57.8, GROUND_Y + 0.04, -16.5);
  gardenLawn.receiveShadow = true;
  group.add(gardenLawn);

  const fountainRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.28, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 })
  );
  fountainRim.rotation.x = Math.PI / 2;
  fountainRim.position.set(57.8, GROUND_Y + 0.28, -16.5);
  group.add(fountainRim);

  const fountainWater = new THREE.Mesh(
    new THREE.CircleGeometry(1.95, 24),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.25 })
  );
  fountainWater.rotation.x = -Math.PI / 2;
  fountainWater.position.set(57.8, GROUND_Y + 0.32, -16.5);
  group.add(fountainWater);
  addBoxCollider(colliders, 'fountain', 57.8, -16.5, 3.8, 3.8);

  // Outdoor Campus Notice Board
  const noticeStand = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.14), woodMat);
  noticeStand.position.set(54.2, GROUND_Y + 1.8, -2.0);
  group.add(noticeStand);
  const noticeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.32),
    new THREE.MeshStandardMaterial({ map: createNoticeBoardTexture(), roughness: 0.78 })
  );
  noticeFace.position.set(54.2, GROUND_Y + 1.8, -2.1);
  noticeFace.rotation.y = Math.PI;
  group.add(noticeFace);
  addInteract('campus_notice', 'Campus Notice Board', 'Check timetable & events', 54.2, GROUND_Y + 1.2, -2.5, 2.5, GROUND_Y + 2.9, 0xfacc15);

  // ------------------------------------------------------------------
  // 5. SHARMA JI CANTEEN (x: 52..65, z: 4..14)
  // ------------------------------------------------------------------
  const canteenBase = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.2, 7.6), creamWallMat);
  canteenBase.position.set(58.5, GROUND_Y + 2.1, 10.6);
  canteenBase.castShadow = true;
  group.add(canteenBase);
  addBoxCollider(colliders, 'canteen_building', 58.5, 10.6, 11.7, 7.8);

  // Colorful striped awning
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 0.2, 2.8),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.65 })
  );
  awning.position.set(58.5, GROUND_Y + 3.1, 5.8);
  awning.rotation.x = 0.22;
  group.add(awning);

  // Menu board
  const menuBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 2.0),
    new THREE.MeshStandardMaterial({ map: createCanteenMenuTexture(), roughness: 0.5 })
  );
  menuBoard.position.set(58.5, GROUND_Y + 4.9, 6.72);
  menuBoard.rotation.y = Math.PI;
  group.add(menuBoard);

  // Service counter
  const counter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.1, 0.9), woodMat);
  counter.position.set(58.5, GROUND_Y + 0.55, 6.4);
  group.add(counter);

  const canteenUncle = createStudentCharacter({
    shirtColor: 0xf59e0b,
    pantsColor: 0x334155,
    skinColor: 0xc2855c,
    hairColor: 0x3f3f46,
    shoeColor: 0x1c1917,
    hasMustache: true,
  });
  canteenUncle.group.position.set(58.5, GROUND_Y, 5.6);
  canteenUncle.group.rotation.y = Math.PI;
  group.add(canteenUncle.group);
  addInteract('canteen_uncle', 'Sharma Ji Canteen', 'Buy Chai (₹10) or Samosa (₹15)', 58.5, GROUND_Y + 1.0, 5.0, 2.8, GROUND_Y + 2.4, 0xf97316);

  // ------------------------------------------------------------------
  // 6. COMPUTER LAB, FACULTY ROOM & LIBRARY (Around Courtyard East)
  // ------------------------------------------------------------------
  const makeCampusPavilion = (
    id: string,
    cx: number,
    cz: number,
    w: number,
    d: number,
    title: string,
    sub: string,
    accentHex: string,
    interactLabel: string,
    interactHint: string,
    doorFacing: 'west' | 'south'
  ) => {
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, 4.8, d), brickMat);
    bldg.position.set(cx, GROUND_Y + 2.4, cz);
    bldg.castShadow = true;
    group.add(bldg);
    addBoxCollider(colliders, id, cx, cz, w + 0.2, d + 0.2);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w - 1, 5.8), 1.4),
      new THREE.MeshStandardMaterial({ map: createSignTexture(title, sub, accentHex, '#fef3c7') })
    );
    if (doorFacing === 'west') {
      sign.position.set(cx - w / 2 - 0.06, GROUND_Y + 3.4, cz);
      sign.rotation.y = -Math.PI / 2;
      addInteract(id, interactLabel, interactHint, cx - w / 2 - 1.2, GROUND_Y + 1.0, cz, 2.6, GROUND_Y + 2.4, 0x38bdf8);
    } else {
      sign.position.set(cx, GROUND_Y + 3.4, cz + d / 2 + 0.06);
      addInteract(id, interactLabel, interactHint, cx, GROUND_Y + 1.0, cz + d / 2 + 1.2, 2.6, GROUND_Y + 2.4, 0x38bdf8);
    }
    group.add(sign);
  };

  makeCampusPavilion(
    'computer_lab',
    82,
    -23,
    10,
    8,
    'COMPUTER LAB 1',
    'CSE PRACTICAL WING',
    '#1e3a8a',
    'Enter Computer Lab 1',
    'Practice C coding (+Coding Skill)',
    'west'
  );
  makeCampusPavilion(
    'faculty_room',
    69,
    -24,
    8.5,
    6.5,
    'FACULTY ROOM',
    'HOD & PROFESSORS',
    '#7c2d12',
    'Faculty Room',
    'HOD Office (proceed carefully!)',
    'south'
  );
  makeCampusPavilion(
    'library_desk',
    82,
    11,
    10.5,
    8.5,
    'CENTRAL LIBRARY',
    'QUIET STUDY ZONE',
    '#065f46',
    'Central Library',
    'Read Calculus notes (+Knowledge)',
    'west'
  );

  // ------------------------------------------------------------------
  // 7. ACADEMIC BLOCK A, RECEPTION & CLASSROOM 101 (x: 68..92, z: -14..2)
  // ------------------------------------------------------------------
  const ACAD_X0 = 68.0;
  const ACAD_MID_X = 76.0;
  const ACAD_X1 = 92.0;
  const ACAD_Z0 = -14.0;
  const ACAD_Z1 = 2.0;
  const ACAD_H = 4.6;

  // Floor inside Academic Block & Classroom 101
  const acadFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(ACAD_X1 - ACAD_X0, ACAD_Z1 - ACAD_Z0),
    new THREE.MeshStandardMaterial({ map: createTerrazzoFloorTexture(8, 5), roughness: 0.58 })
  );
  acadFloor.rotation.x = -Math.PI / 2;
  acadFloor.position.set((ACAD_X0 + ACAD_X1) / 2, GROUND_Y + 0.02, (ACAD_Z0 + ACAD_Z1) / 2);
  acadFloor.receiveShadow = true;
  group.add(acadFloor);

  // Ceiling inside Academic Block
  const acadCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(ACAD_X1 - ACAD_X0 + 0.4, ACAD_Z1 - ACAD_Z0 + 0.4),
    new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.92 })
  );
  acadCeiling.rotation.x = Math.PI / 2;
  acadCeiling.position.set((ACAD_X0 + ACAD_X1) / 2, GROUND_Y + ACAD_H, (ACAD_Z0 + ACAD_Z1) / 2);
  group.add(acadCeiling);

  const addAcadWall = (id: string, cx: number, cz: number, w: number, d: number, mat: THREE.Material = creamWallMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, ACAD_H, d), mat);
    m.position.set(cx, GROUND_Y + ACAD_H / 2, cz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    addBoxCollider(colliders, id, cx, cz, w, d);
  };

  // West Front Wall (split by wide main entrance z ∈ [-8.2, -3.8])
  addAcadWall('acad_w_n', ACAD_X0, -11.1, 0.3, 5.8, brickMat);
  addAcadWall('acad_w_s', ACAD_X0, -0.9, 0.3, 5.8, brickMat);
  const acadHdr = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.4, 4.4), brickMat);
  acadHdr.position.set(ACAD_X0, GROUND_Y + ACAD_H - 0.7, -6.0);
  group.add(acadHdr);

  const acadFrontSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 1.5),
    new THREE.MeshStandardMaterial({ map: createSignTexture('ACADEMIC BLOCK A', 'RECEPTION & CLASSROOM LH-101', '#7c2d12', '#fef3c7') })
  );
  acadFrontSign.position.set(ACAD_X0 - 0.2, GROUND_Y + ACAD_H - 0.2, -6.0);
  acadFrontSign.rotation.y = -Math.PI / 2;
  group.add(acadFrontSign);

  // North, South, East perimeter walls
  addAcadWall('acad_north', (ACAD_X0 + ACAD_X1) / 2, ACAD_Z0, ACAD_X1 - ACAD_X0, 0.3, brickMat);
  addAcadWall('acad_south', (ACAD_X0 + ACAD_X1) / 2, ACAD_Z1, ACAD_X1 - ACAD_X0, 0.3, brickMat);
  addAcadWall('acad_east', ACAD_X1, (ACAD_Z0 + ACAD_Z1) / 2, 0.3, ACAD_Z1 - ACAD_Z0, creamWallMat);

  // Interior partition wall separating Lobby and Classroom 101 (split by door z ∈ [-7.2, -4.8])
  addAcadWall('class_part_n', ACAD_MID_X, -10.6, 0.26, 6.8);
  addAcadWall('class_part_s', ACAD_MID_X, -1.4, 0.26, 6.8);
  const doorHdr = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.8, 2.4), creamWallMat);
  doorHdr.position.set(ACAD_MID_X, GROUND_Y + ACAD_H - 0.9, -6.0);
  group.add(doorHdr);

  // LH-101 Doorplate
  const lh101Sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.65),
    new THREE.MeshStandardMaterial({ map: createSignTexture('LH-101', 'MATHEMATICS I', '#1b4332', '#fde047') })
  );
  lh101Sign.position.set(ACAD_MID_X - 0.16, GROUND_Y + 3.1, -6.0);
  lh101Sign.rotation.y = -Math.PI / 2;
  group.add(lh101Sign);

  // Hinged Classroom 101 Door
  const classroomDoorPivot = new THREE.Group();
  classroomDoorPivot.position.set(ACAD_MID_X, GROUND_Y, -7.2);
  const cDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.75, 2.38), woodMat);
  cDoorLeaf.position.set(0, 1.375, 1.19);
  cDoorLeaf.castShadow = true;
  classroomDoorPivot.add(cDoorLeaf);
  group.add(classroomDoorPivot);
  const classroomDoorCollider = addBoxCollider(colliders, 'classroom_101_door', ACAD_MID_X, -6.0, 0.35, 2.4, true);

  addInteract('classroom_door', 'Open Classroom LH-101', 'Maths I lecture inside!', ACAD_MID_X - 0.9, GROUND_Y + 1.1, -6.0, 2.5, GROUND_Y + 2.15, 0xf59e0b);

  // Reception Desk & Ms. Meera NPC inside Lobby
  const recDesk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 3.4), woodMat);
  recDesk.position.set(71.8, GROUND_Y + 0.525, -10.8);
  group.add(recDesk);
  addBoxCollider(colliders, 'reception_desk', 71.8, -10.8, 1.2, 3.5);

  const receptionistChar = createStudentCharacter({
    shirtColor: 0x0d9488,
    pantsColor: 0x1e293b,
    skinColor: 0xd9a077,
    hairColor: 0x1c1917,
    shoeColor: 0x334155,
  });
  receptionistChar.group.position.set(71.8, GROUND_Y, -12.1);
  group.add(receptionistChar.group);
  addInteract('receptionist', 'Academic Reception', 'Ask where LH-101 is', 71.8, GROUND_Y + 1.0, -9.8, 2.6, GROUND_Y + 2.25, 0x14b8a6);

  // Classroom Lights
  const lobbyLight = new THREE.PointLight(0xfff1d6, 2.8, 16, 1.1);
  lobbyLight.position.set(72, GROUND_Y + 3.8, -6.0);
  group.add(lobbyLight);

  const classLight1 = new THREE.PointLight(0xffffff, 3.5, 20, 1.0);
  classLight1.position.set(82, GROUND_Y + 4.0, -6.0);
  group.add(classLight1);

  const classLight2 = new THREE.PointLight(0xfff7ed, 3.2, 18, 1.0);
  classLight2.position.set(88.5, GROUND_Y + 4.0, -6.0);
  group.add(classLight2);

  // Classroom Ceiling Fans
  [81.5, 87.5].forEach((fx) => {
    const cf = createCeilingFan();
    cf.position.set(fx, GROUND_Y + ACAD_H, -6.0);
    group.add(cf);
    const sp = cf.getObjectByName('fanSpinner');
    if (sp) classroomFans.push(sp);
  });

  // Blackboard on East Wall of Classroom 101
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 6.2), woodMat);
  boardFrame.position.set(ACAD_X1 - 0.22, GROUND_Y + 2.35, -6.0);
  group.add(boardFrame);
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(5.9, 2.1),
    new THREE.MeshStandardMaterial({ map: createBlackboardTexture(), roughness: 0.72 })
  );
  boardFace.position.set(ACAD_X1 - 0.3, GROUND_Y + 2.35, -6.0);
  boardFace.rotation.y = -Math.PI / 2;
  group.add(boardFace);
  addInteract('blackboard', 'Blackboard Maths Task', 'Solve f\'(2) for Prof. Kulkarni!', 89.2, GROUND_Y + 1.2, -6.0, 2.7, GROUND_Y + 2.9, 0x34d399);

  // Raised Podium & Professor Desk
  const podium = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.96, 1.8), woodMat);
  podium.position.set(88.5, GROUND_Y + 0.48, -6.0);
  podium.castShadow = true;
  group.add(podium);
  addBoxCollider(colliders, 'prof_podium', 88.5, -6.0, 1.2, 1.85);

  // Overhead Projector hanging from ceiling
  const projBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.55), metalMat);
  projBox.position.set(83.5, GROUND_Y + 3.85, -6.0);
  group.add(projBox);
  const projRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), metalMat);
  projRod.position.set(83.5, GROUND_Y + 4.25, -6.0);
  group.add(projRod);

  // Windows painted/inset along North & South walls
  const winGlassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x7dd3fc, emissiveIntensity: 0.25, roughness: 0.2 });
  [79.5, 84.5, 89.0].forEach((wx) => {
    const wn = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), winGlassMat);
    wn.position.set(wx, GROUND_Y + 2.6, ACAD_Z0 + 0.18);
    group.add(wn);
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), winGlassMat);
    ws.position.set(wx, GROUND_Y + 2.6, ACAD_Z1 - 0.18);
    ws.rotation.y = Math.PI;
    group.add(ws);
  });

  // ------------------------------------------------------------------
  // 8. STUDENT BENCHES (6 Benches: 3 rows × 2 cols) & 8 STUDENT NPCs
  // ------------------------------------------------------------------
  const benchRows = [84.6, 81.8, 79.0]; // Front → Back
  const benchCols = [-9.6, -2.4]; // Left (north) & Right (south)
  benchRows.forEach((bx, r) => {
    benchCols.forEach((bz, c) => {
      const bench = makeStudentBench(woodMat, metalMat);
      bench.position.set(bx, GROUND_Y, bz);
      group.add(bench);
      addBoxCollider(colliders, `bench_${r}_${c}`, bx + 0.05, bz, 1.05, 2.35);
    });
  });

  // Player's empty seat marker (Middle-left bench right slot!)
  const seatAnchor = new THREE.Vector3(78.66, GROUND_Y, -3.15);
  addInteract(
    'player_bench',
    'Sit on Bench (LH-101)',
    'Take your seat for Maths Lecture',
    78.66,
    GROUND_Y + 0.9,
    -3.15,
    2.4,
    GROUND_Y + 1.8,
    0xf59e0b
  );

  // Strict Professor NPC — Prof. R. Kulkarni
  const profChar = createStudentCharacter({
    shirtColor: 0xe2e8f0,
    pantsColor: 0x334155,
    skinColor: 0xc28a62,
    hairColor: 0x4b5563,
    shoeColor: 0x111827,
    hasGlasses: true,
    hasMustache: true,
  });
  profChar.group.position.set(87.3, GROUND_Y, -6.0);
  profChar.group.rotation.y = -Math.PI / 2;
  group.add(profChar.group);
  addInteract('prof_kulkarni', 'Prof. R. Kulkarni', 'Attendance & Maths lecture', 87.3, GROUND_Y + 1.1, -6.0, 3.0, GROUND_Y + 2.45, 0xef4444);

  // 8 Distinct Animated Classroom Student NPCs
  const stuDefs: {
    id: string;
    name: string;
    roleHint: string;
    role: AnimatedClassroomNPC['role'];
    x: number;
    z: number;
    shirt: number;
    pants: number;
    skin: number;
  }[] = [
    { id: 'stu_ananya', name: 'Ananya (Topper)', roleHint: 'Ask about integration notes', role: 'topper', x: 84.25, z: -10.1, shirt: 0x0d9488, pants: 0x1e293b, skin: 0xd9a077 },
    { id: 'stu_priya_cr', name: 'Priya (CR)', roleHint: 'Latest class announcements', role: 'cr', x: 84.25, z: -9.0, shirt: 0x7c3aed, pants: 0x334155, skin: 0xcf936a },
    { id: 'stu_sneha_helpful', name: 'Sneha (Helpful)', roleHint: 'Free photocopied notes', role: 'helpful', x: 84.25, z: -2.9, shirt: 0xdb2777, pants: 0x1e293b, skin: 0xd9a077 },
    { id: 'stu_rohan_funny', name: 'Rohan (Funny)', roleHint: 'Calculus joke incoming', role: 'funny', x: 81.45, z: -10.1, shirt: 0xd97706, pants: 0x1e293b, skin: 0xc98d63 },
    { id: 'stu_vikram_sleepy', name: 'Vikram (Sleepy)', roleHint: 'Almost asleep in class', role: 'sleepy', x: 81.45, z: -9.0, shirt: 0x475569, pants: 0x0f172a, skin: 0xc2855c },
    { id: 'stu_arjun_gamer', name: 'Arjun (Gamer)', roleHint: '3 AM ranked queue talk', role: 'gamer', x: 81.45, z: -1.85, shirt: 0x2563eb, pants: 0x1e293b, skin: 0xcf936a },
    { id: 'stu_bunty_class', name: 'Bunty (Backbench)', roleHint: 'Hiding cricket score phone', role: 'backbench', x: 78.65, z: -10.1, shirt: 0xdc2626, pants: 0x1e293b, skin: 0xc98d63 },
    { id: 'stu_manish_notes', name: 'Manish (PDF Guy)', roleHint: 'Needs notes again', role: 'notes', x: 78.65, z: -9.0, shirt: 0x16a34a, pants: 0x334155, skin: 0xd9a077 },
  ];

  stuDefs.forEach((d, idx) => {
    const ch = createStudentCharacter({
      shirtColor: d.shirt,
      pantsColor: d.pants,
      skinColor: d.skin,
      hairColor: 0x18181b,
      shoeColor: 0xe2e8f0,
    });
    // Seat posture directly on bench
    ch.group.position.set(d.x, GROUND_Y - 0.12, d.z);
    ch.group.rotation.y = Math.PI / 2;
    ch.leftLeg.rotation.x = -Math.PI / 2.2;
    ch.rightLeg.rotation.x = -Math.PI / 2.2;
    ch.leftArm.rotation.x = -0.6;
    ch.rightArm.rotation.x = -0.6;
    group.add(ch.group);

    classroomNPCs.push({ id: d.id, char: ch, role: d.role, phaseOffset: idx * 0.9 });
    addInteract(d.id, d.name, d.roleHint, d.x - 0.25, GROUND_Y + 0.9, d.z, 1.9);
  });

  // Floating 3D Waypoint Beacon guiding player to active objective!
  const navBeacon = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.95, 6),
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.85 })
  );
  navBeacon.rotation.x = Math.PI;
  navBeacon.position.set(0, 2.7, -3.5);
  group.add(navBeacon);

  return {
    group,
    classroomDoorPivot,
    classroomDoorCollider,
    profChar,
    classroomNPCs,
    classroomFans,
    fountainWater,
    seatAnchor,
    navBeacon,
  };
}
