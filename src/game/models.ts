import * as THREE from 'three';
import {
  createBedsheetTexture,
  createContactShadowTexture,
  createLaptopScreenTexture,
  createWoodTexture,
} from './textures';

export interface CharacterAppearance {
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  shoeColor: number;
  hasBackpack?: boolean;
  hasGlasses?: boolean;
  hasMustache?: boolean;
}

export interface ArticulatedCharacter {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  body: THREE.Group;
  shadow: THREE.Mesh;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getContactShadow(radius = 0.48): THREE.Mesh {
  if (!sharedShadowTex) sharedShadowTex = createContactShadowTexture();
  const mat = new THREE.MeshBasicMaterial({
    map: sharedShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  return mesh;
}

/** Stylized cartoon 3D Indian engineering student character with articulated limbs */
export function createStudentCharacter(appearance: CharacterAppearance): ArticulatedCharacter {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: appearance.skinColor, roughness: 0.65, metalness: 0.0 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: appearance.shirtColor, roughness: 0.8, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: appearance.pantsColor, roughness: 0.85, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: appearance.hairColor, roughness: 0.72, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: appearance.shoeColor, roughness: 0.45, metalness: 0.05 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6, metalness: 0.0 });

  // Ground contact shadow
  const shadow = getContactShadow(0.45);
  group.add(shadow);

  // Legs pivoted at hip (y = 0.78)
  const makeLeg = (xOffset: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.78, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.62, 10), pantsMat);
    thigh.position.y = -0.32;
    thigh.castShadow = true;
    legPivot.add(thigh);

    // Sneaker upper + sole
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.30), shoeMat);
    shoe.position.set(0, -0.69, 0.05);
    shoe.castShadow = true;
    legPivot.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.035, 0.31), soleMat);
    sole.position.set(0, -0.755, 0.05);
    legPivot.add(sole);

    return legPivot;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  group.add(leftLeg, rightLeg);

  // Upper body group (for breathing / bounce)
  const body = new THREE.Group();
  body.position.y = 0.78;
  group.add(body);

  // Torso (slightly tapered hoodie/shirt)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.62, 12), shirtMat);
  torso.position.y = 0.31;
  torso.scale.set(1.15, 1, 0.78);
  torso.castShadow = true;
  body.add(torso);

  // Collar / hoodie neck trim
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.75, metalness: 0.0 });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.61, 0.02);
  body.add(collar);

  // ID Card Lanyard strap on front chest (iconic Indian BTech detail!)
  const lanyardMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6, metalness: 0.1 });
  const lanyard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.02), lanyardMat);
  lanyard.position.set(0.03, 0.36, 0.185);
  body.add(lanyard);

  // Optional Backpack
  if (appearance.hasBackpack) {
    const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.05 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.18), packMat);
    pack.position.set(0, 0.34, -0.22);
    pack.castShadow = true;
    body.add(pack);

    const packPocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.20, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7, metalness: 0.05 })
    );
    packPocket.position.set(0, 0.24, -0.32);
    body.add(packPocket);
  }

  // Arms pivoted at shoulder
  const makeArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.30, 0.56, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.34, 10), shirtMat);
    sleeve.position.y = -0.15;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.24, 10), skinMat);
    forearm.position.y = -0.40;
    forearm.castShadow = true;
    armPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), skinMat);
    hand.position.y = -0.54;
    armPivot.add(hand);

    return armPivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // Head pivoted at neck
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 10), skinMat);
  neck.position.y = 0.04;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  cranium.position.y = 0.26;
  cranium.scale.set(0.96, 1.04, 0.98);
  cranium.castShadow = true;
  head.add(cranium);

  // Ears
  [-0.225, 0.225].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    ear.position.set(ex, 0.25, 0);
    head.add(ear);
  });

  // Stylized spiky/tufted hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.252, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 0.29, -0.02);
  hairCap.castShadow = true;
  head.add(hairCap);

  const hairTuft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.22), hairMat);
  hairTuft.position.set(0, 0.49, 0.08);
  hairTuft.rotation.x = -0.25;
  head.add(hairTuft);

  // Expressive eyes
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });
  [-0.082, 0.082].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), eyeWhiteMat);
    eye.position.set(ex, 0.28, 0.21);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), pupilMat);
    pupil.position.set(ex, 0.28, 0.238);
    head.add(pupil);
  });

  // Eyebrows
  [-0.085, 0.085].forEach((ex) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.02), hairMat);
    brow.position.set(ex, 0.34, 0.225);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    head.add(brow);
  });

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.06, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.235, 0.24);
  head.add(nose);

  // Smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.01, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x5c2b29, roughness: 0.6 })
  );
  smile.position.set(0, 0.19, 0.22);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // Optional Warden Mustache & Glasses
  if (appearance.hasMustache) {
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.035), hairMat);
    mustache.position.set(0, 0.205, 0.232);
    head.add(mustache);
  }
  if (appearance.hasGlasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.7 });
    [-0.082, 0.082].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 6, 14), frameMat);
      rim.position.set(gx, 0.28, 0.236);
      head.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.009, 0.01), frameMat);
    bridge.position.set(0, 0.285, 0.238);
    head.add(bridge);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm, head, body, shadow };
}

/** Wooden hostel cot bed with toggleable messy / neatly folded blanket */
export function createHostelBed(
  sheetPrimary: string,
  sheetStripe: string
): {
  group: THREE.Group;
  messyBlanket: THREE.Group;
  neatBlanket: THREE.Group;
} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#82532e', '#523219'),
    roughness: 0.68,
    metalness: 0.04,
  });
  const sheetMat = new THREE.MeshStandardMaterial({
    map: createBedsheetTexture(sheetPrimary, sheetStripe),
    roughness: 0.92,
    metalness: 0.0,
  });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf8f5ee, roughness: 0.9 });

  // 4 corner posts
  const postGeo = new THREE.BoxGeometry(0.09, 0.92, 0.09);
  const posts: [number, number][] = [
    [-0.52, -1.0],
    [0.52, -1.0],
    [-0.52, 1.0],
    [0.52, 1.0],
  ];
  posts.forEach(([x, z]) => {
    const p = new THREE.Mesh(postGeo, woodMat);
    p.position.set(x, 0.46, z);
    p.castShadow = true;
    p.receiveShadow = true;
    group.add(p);
  });

  // Tall headboard at -Z
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.56, 0.07), woodMat);
  headboard.position.set(0, 0.68, -1.0);
  headboard.castShadow = true;
  group.add(headboard);

  // Footboard
  const footboard = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.06), woodMat);
  footboard.position.set(0, 0.52, 1.0);
  footboard.castShadow = true;
  group.add(footboard);

  // Frame base
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.14, 2.02), woodMat);
  frame.position.set(0, 0.34, 0);
  frame.castShadow = true;
  frame.receiveShadow = true;
  group.add(frame);

  // Mattress
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.18, 1.92),
    new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.92 })
  );
  mattress.position.set(0, 0.5, 0);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  group.add(mattress);

  // Pillow
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.42), pillowMat);
  pillow.position.set(0, 0.64, -0.68);
  pillow.rotation.x = 0.08;
  pillow.castShadow = true;
  group.add(pillow);

  // Messy blanket group (initial state)
  const messyBlanket = new THREE.Group();
  const lump1 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.9), sheetMat);
  lump1.position.set(0.05, 0.62, 0.22);
  lump1.rotation.y = 0.16;
  lump1.rotation.z = 0.05;
  lump1.castShadow = true;
  messyBlanket.add(lump1);

  const lump2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.52), sheetMat);
  lump2.position.set(-0.12, 0.68, 0.52);
  lump2.rotation.y = -0.32;
  lump2.rotation.x = 0.12;
  lump2.castShadow = true;
  messyBlanket.add(lump2);
  group.add(messyBlanket);

  // Neat blanket group (shown after making bed)
  const neatBlanket = new THREE.Group();
  const smoothSheet = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.07, 1.38), sheetMat);
  smoothSheet.position.set(0, 0.605, 0.28);
  smoothSheet.castShadow = true;
  neatBlanket.add(smoothSheet);

  const foldedEdge = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.09, 0.22), sheetMat);
  foldedEdge.position.set(0, 0.635, -0.3);
  neatBlanket.add(foldedEdge);
  neatBlanket.visible = false;
  group.add(neatBlanket);

  return { group, messyBlanket, neatBlanket };
}

/** Indian hostel study desk with laptop, books, desk lamp, Maggi mug */
export function createStudyDesk(): {
  group: THREE.Group;
  laptopScreenMat: THREE.MeshStandardMaterial;
  notesMesh: THREE.Group;
} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#9b6b42', '#644023'),
    roughness: 0.6,
    metalness: 0.05,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 });

  // Desktop
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.8), woodMat);
  top.position.set(0, 0.76, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Drawer cabinet on right
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.72), woodMat);
  cabinet.position.set(0.56, 0.39, 0);
  cabinet.castShadow = true;
  group.add(cabinet);

  // Drawer handles
  [0.54, 0.32].forEach((hy) => {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.03), metalMat);
    handle.position.set(0.56, hy, 0.375);
    group.add(handle);
  });

  // Left steel legs
  [
    [-0.72, -0.32],
    [-0.72, 0.32],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.73, 8), metalMat);
    leg.position.set(lx, 0.365, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Open Laptop
  const laptopBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.022, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.32, metalness: 0.75 })
  );
  laptopBase.position.set(-0.22, 0.802, 0.06);
  laptopBase.castShadow = true;
  group.add(laptopBase);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(-0.22, 0.81, -0.09);
  lidGroup.rotation.x = -0.22;
  const lidBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.30, 0.018),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.8 })
  );
  lidBack.position.set(0, 0.15, 0);
  lidGroup.add(lidBack);

  const screenTex = createLaptopScreenTexture(false);
  const laptopScreenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), laptopScreenMat);
  screenMesh.position.set(0, 0.15, 0.012);
  lidGroup.add(screenMesh);
  group.add(lidGroup);

  // Stack of Engineering textbooks & Maths Notes (picked up during mission)
  const notesMesh = new THREE.Group();
  const bookColors = [0x2563eb, 0xdc2626, 0x0f766e];
  bookColors.forEach((col, i) => {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.045, 0.36),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 })
    );
    book.position.set(0.32, 0.815 + i * 0.046, -0.06);
    book.rotation.y = (i - 1) * 0.12;
    book.castShadow = true;
    notesMesh.add(book);
  });
  group.add(notesMesh);

  // Brass study lamp
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.82 });
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.03, 14), brassMat);
  lampBase.position.set(-0.62, 0.805, -0.2);
  group.add(lampBase);
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.38, 8), brassMat);
  lampArm.position.set(-0.62, 0.99, -0.18);
  lampArm.rotation.x = 0.22;
  group.add(lampArm);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.14, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4, side: THREE.DoubleSide })
  );
  lampShade.position.set(-0.6, 1.16, -0.08);
  lampShade.rotation.x = 0.5;
  group.add(lampShade);

  // Wooden chair pushed slightly back
  const chair = new THREE.Group();
  chair.position.set(-0.18, 0, 0.68);
  chair.rotation.y = 0.15;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), woodMat);
  seat.position.y = 0.46;
  seat.castShadow = true;
  chair.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.04), woodMat);
  back.position.set(0, 0.69, 0.2);
  back.castShadow = true;
  chair.add(back);
  [
    [-0.19, -0.18],
    [0.19, -0.18],
    [-0.19, 0.18],
    [0.19, 0.18],
  ].forEach(([cx, cz]) => {
    const cLeg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 0.04), metalMat);
    cLeg.position.set(cx, 0.23, cz);
    chair.add(cLeg);
  });
  group.add(chair);

  return { group, laptopScreenMat, notesMesh };
}

/** Iconic Indian blue-grey steel Godrej almirah with top suitcase */
export function createSteelAlmirah(): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x4b6478,
    roughness: 0.38,
    metalness: 0.65,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.22,
    metalness: 0.9,
  });

  // Main body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.02, 0.56), steelMat);
  body.position.y = 1.07;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Feet
  [
    [-0.5, -0.22],
    [0.5, -0.22],
    [-0.5, 0.22],
    [0.5, 0.22],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.1), trimMat);
    foot.position.set(fx, 0.035, fz);
    group.add(foot);
  });

  // Door seam
  const seam = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 1.9, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
  );
  seam.position.set(0, 1.07, 0.285);
  group.add(seam);

  // Chrome handles
  [-0.08, 0.08].forEach((hx) => {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.04), trimMat);
    handle.position.set(hx, 1.15, 0.3);
    group.add(handle);
  });

  // Stacked vintage red trolley suitcase on top
  const suitcase = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.26, 0.44),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.52, metalness: 0.15 })
  );
  suitcase.position.set(-0.1, 2.21, 0);
  suitcase.rotation.y = 0.08;
  suitcase.castShadow = true;
  group.add(suitcase);

  return group;
}

/** Classic 3-blade Indian Bajaj-style ceiling fan */
export function createCeilingFan(): THREE.Group {
  const fanRoot = new THREE.Group();
  const metalWhite = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.35, metalness: 0.3 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.35, metalness: 0.65 });

  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.09, 12), metalWhite);
  canopy.position.y = -0.045;
  fanRoot.add(canopy);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), metalWhite);
  rod.position.y = -0.25;
  fanRoot.add(rod);

  const spinner = new THREE.Group();
  spinner.position.y = -0.46;
  spinner.name = 'fanSpinner';

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.09, 16), metalWhite);
  spinner.add(hub);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.015, 8, 20), accentMat);
  ring.rotation.x = Math.PI / 2;
  spinner.add(ring);

  for (let i = 0; i < 3; i++) {
    const bladeHolder = new THREE.Group();
    bladeHolder.rotation.y = (i * Math.PI * 2) / 3;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.015, 0.72), metalWhite);
    blade.position.set(0, 0, 0.50);
    blade.rotation.z = 0.08;
    bladeHolder.add(blade);
    spinner.add(bladeHolder);
  }

  fanRoot.add(spinner);
  return fanRoot;
}

/** Stainless-steel drinking water cooler for hostel corridor */
export function createWaterCooler(): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.4 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.15 });

  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.32, 0.62), steelMat);
  body.position.y = 0.66;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Drip tray shelf
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.28), darkMat);
  tray.position.set(0, 0.78, 0.41);
  group.add(tray);

  // Blue branding panel
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.77, 0.2, 0.02), blueMat);
  band.position.set(0, 1.16, 0.31);
  group.add(band);

  // Twin chrome taps
  [-0.16, 0.16].forEach((tx) => {
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), darkMat);
    tap.rotation.x = Math.PI / 2;
    tap.position.set(tx, 0.98, 0.36);
    group.add(tap);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.07, 8), steelMat);
    spout.position.set(tx, 0.94, 0.41);
    group.add(spout);
  });

  return group;
}

/** Stylized hostel campus tree (neem / banyan vibe) */
export function createCampusTree(scale = 1): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.92 });
  const leafColors = [0x3d8141, 0x4b9448, 0x2f6b36];

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.4, 8), trunkMat);
  trunk.position.y = 1.2;
  trunk.castShadow = true;
  group.add(trunk);

  const puffs: [number, number, number, number][] = [
    [0, 3.0, 0, 1.35],
    [-0.75, 2.65, 0.35, 0.95],
    [0.8, 2.75, -0.25, 0.92],
    [0.15, 3.65, 0.25, 0.9],
  ];
  puffs.forEach(([x, y, z, r], i) => {
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      new THREE.MeshStandardMaterial({ color: leafColors[i % leafColors.length], roughness: 0.85 })
    );
    foliage.position.set(x, y, z);
    foliage.castShadow = true;
    group.add(foliage);
  });

  group.scale.setScalar(scale);
  return group;
}

/** Simple acoustic guitar propped against hostel wall */
export function createAcousticGuitar(): THREE.Group {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0xc2783e, roughness: 0.52, metalness: 0.08 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2c1b12, roughness: 0.6 });

  const bodyLower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 16), wood);
  bodyLower.rotation.x = Math.PI / 2;
  bodyLower.position.y = 0.26;
  group.add(bodyLower);

  const bodyUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 16), wood);
  bodyUpper.rotation.x = Math.PI / 2;
  bodyUpper.position.y = 0.48;
  group.add(bodyUpper);

  const soundHole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.11, 14), dark);
  soundHole.rotation.x = Math.PI / 2;
  soundHole.position.y = 0.43;
  group.add(soundHole);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.55, 0.03), dark);
  neck.position.set(0, 0.82, 0.02);
  group.add(neck);

  const headstock = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.13, 0.03), wood);
  headstock.position.set(0, 1.13, 0.02);
  group.add(headstock);

  group.rotation.x = -0.18;
  return group;
}

/** Electric Kettle + Maggi Cup station */
export function createMaggiStation(): THREE.Group {
  const group = new THREE.Group();
  const tableMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#7f5539', '#4a301e'),
    roughness: 0.65,
  });
  const stool = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.54, 0.56), tableMat);
  stool.position.y = 0.27;
  stool.castShadow = true;
  stool.receiveShadow = true;
  group.add(stool);

  // Kettle base
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.12, 0.03, 14),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 })
  );
  base.position.set(-0.14, 0.555, 0);
  group.add(base);

  // Stainless steel kettle body
  const kettle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.11, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 })
  );
  kettle.position.set(-0.14, 0.68, 0);
  kettle.castShadow = true;
  group.add(kettle);

  // Handle
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.016, 8, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
  );
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(-0.04, 0.69, 0);
  group.add(handle);

  // Glowing power LED
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 })
  );
  led.position.set(-0.14, 0.6, 0.11);
  group.add(led);

  // Yellow Maggi packet
  const maggiPack = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.04, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 })
  );
  maggiPack.position.set(0.18, 0.56, 0.06);
  maggiPack.rotation.y = 0.25;
  group.add(maggiPack);

  return group;
}
