import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

export function makeWoodTexture(baseHex, grainHex) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = grainHex;
  ctx.globalAlpha = 0.13;
  for (let i = 0; i < 44; i += 1) {
    ctx.lineWidth = 1 + (i % 3) * 0.7;
    ctx.beginPath();
    const y = (i / 44) * 256;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 3.5, 170, y - Math.cos(i) * 3.5, 256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export const palette = {
  sage: 0x68a078,
  sageDeep: 0x3d7a56,
  sageSoft: 0xa7c5af,
  terracotta: 0xe08c3c,
  ochre: 0xd85f27,
  lilac: 0xc8b8f0,
  slate: 0x5c738a,
  coralRed: 0xd85f27,
  cobaltBlue: 0x8b7bc4,
  cream: 0xfaf8f4,
  ink: 0x1a1a1a
};

export const materials = {
  birch: new THREE.MeshStandardMaterial({
    map: makeWoodTexture("#e6d5b8", "#c2a882"),
    roughness: 0.6
  }),
  walnut: new THREE.MeshStandardMaterial({
    map: makeWoodTexture("#85603f", "#5b3e24"),
    roughness: 0.56
  }),
  chairWood: new THREE.MeshStandardMaterial({
    map: makeWoodTexture("#b89468", "#8d6a43"),
    roughness: 0.64
  }),
  trimWood: new THREE.MeshStandardMaterial({ color: 0xc5a67c, roughness: 0.58 }),
  sageFelt: new THREE.MeshStandardMaterial({ color: 0x355f46, roughness: 0.9 }),
  sagePaint: new THREE.MeshStandardMaterial({ color: 0x467a5c, roughness: 0.52 }),
  terracottaPaint: new THREE.MeshStandardMaterial({ color: 0xcf7a40, roughness: 0.48 }),
  slatePaint: new THREE.MeshStandardMaterial({ color: 0x5c738a, roughness: 0.52 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xd7ae54, roughness: 0.28, metalness: 0.72 }),
  coinGold: new THREE.MeshStandardMaterial({ color: 0xf0c75e, roughness: 0.26, metalness: 0.68 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xc4c9cf, roughness: 0.32, metalness: 0.68 }),
  charcoal: new THREE.MeshStandardMaterial({ color: 0x322f2b, roughness: 0.9 }),
  creamMat: new THREE.MeshStandardMaterial({ color: 0xf9f5ed, roughness: 0.65 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0xf1f8fb,
    roughness: 0.07,
    metalness: 0.02,
    transparent: true,
    opacity: 0.32
  }),
  clearJar: new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.02,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide
  })
};

export function makeSpeechSprite(message, borderHex = "#285c3f", bgHex = "rgba(255,255,255,0.97)") {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 136;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bgHex;
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(14, 12, 356, 84, 38);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(176, 96);
  ctx.lineTo(192, 120);
  ctx.lineTo(208, 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1c1a17";
  ctx.font = "700 29px 'Source Sans 3', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(message, 192, 55);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(0.78, 0.28, 1);
  sprite.userData.isActor = true;
  sprite.userData.thumbHide = true;
  return sprite;
}

export function makeNoteSprite(symbol = "♪", hex = "#285c3f") {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext("2d");
  ctx.fillStyle = hex;
  ctx.font = "700 62px 'Source Sans 3', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(symbol, 48, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0 }));
  sprite.scale.set(0.18, 0.18, 1);
  return sprite;
}

export function makeCompactTable(width = 1.06, depth = 1.06, height = 0.62) {
  const table = new THREE.Group();
  const topThickness = 0.052;
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, topThickness, depth), materials.birch);
  top.position.y = height - topThickness / 2;
  top.castShadow = true;
  top.receiveShadow = true;
  table.add(top);

  const apronY = height - topThickness - 0.022;
  const inset = 0.055;
  [
    [0, apronY, -(depth / 2 - inset), width - inset * 2, 0.044, 0.028],
    [0, apronY, depth / 2 - inset, width - inset * 2, 0.044, 0.028],
    [-(width / 2 - inset), apronY, 0, 0.028, 0.044, depth - inset * 2],
    [width / 2 - inset, apronY, 0, 0.028, 0.044, depth - inset * 2]
  ].forEach(function (a) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(a[3], a[4], a[5]), materials.trimWood);
    m.position.set(a[0], a[1], a[2]);
    m.castShadow = true;
    table.add(m);
  });

  const legH = height - topThickness;
  const lx = width / 2 - 0.075;
  const lz = depth / 2 - 0.075;
  [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(function (c) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, legH, 16), materials.chairWood);
    leg.position.set(c[0], legH / 2, c[1]);
    leg.castShadow = true;
    table.add(leg);
  });
  table.userData.surfaceY = height;
  table.userData.thumbHide = true;
  return table;
}

export function makeChair(scale = 1) {
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.42), materials.chairWood);
  seat.position.set(0, 0.36, 0.0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  chair.add(seat);

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.036), materials.chairWood);
  topRail.position.set(0, 0.76, -0.235);
  topRail.castShadow = true;
  chair.add(topRail);

  [-0.13, 0, 0.13].forEach(function (sx) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.34, 0.024), materials.chairWood);
    slat.position.set(sx, 0.56, -0.235);
    slat.castShadow = true;
    chair.add(slat);
  });

  [[-0.19, -0.21], [0.19, -0.21], [-0.19, 0.16], [0.19, 0.16]].forEach(function (c) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.36, 12), materials.chairWood);
    leg.position.set(c[0], 0.18, c[1]);
    leg.castShadow = true;
    chair.add(leg);
  });
  chair.scale.setScalar(scale);
  chair.userData.thumbHide = true;
  return chair;
}

export function makeChild(spec, scale = 0.84) {
  const group = new THREE.Group();
  group.userData.isActor = true;
  group.userData.thumbHide = true;
  const skin = new THREE.MeshStandardMaterial({ color: spec.skin || 0xeac09e, roughness: 0.52 });
  const blush = new THREE.MeshStandardMaterial({
    color: spec.blush || 0xe39b8d,
    roughness: 0.68,
    transparent: true,
    opacity: spec.blushOpacity != null ? spec.blushOpacity : 0.85
  });
  const shirt = new THREE.MeshStandardMaterial({ color: spec.shirt || 0x568265, roughness: 0.72 });
  const bottom = new THREE.MeshStandardMaterial({ color: spec.pants || 0x414e5c, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: spec.hair || 0x36261d, roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: spec.shoes || 0xf4f0e8, roughness: 0.62 });
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: spec.iris || 0x261c16, roughness: 0.2 });
  const wearsSkirt = spec.outfit === "skirt" || spec.gender === "girl";

  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), bottom);
  hips.scale.set(wearsSkirt ? 1.1 : 1.06, 0.6, wearsSkirt ? 0.9 : 0.88);
  hips.position.set(0, 0.47, 0.01);
  hips.castShadow = true;

  if (wearsSkirt) {
    // Keep the skirt on the seat and lap so it does not drop through the chair.
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.188, 0.216, 0.145, 22, 1, true),
      bottom
    );
    skirt.position.set(0, 0.452, 0.04);
    skirt.castShadow = true;
    group.add(skirt);
  }

  [-1, 1].forEach(function (side) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.16, 6, 12), wearsSkirt ? skin : bottom);
    thigh.rotation.x = Math.PI / 2.2;
    thigh.position.set(side * 0.092, 0.445, 0.1);
    thigh.castShadow = true;

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.16, 6, 12), skin);
    shin.position.set(side * 0.092, 0.285, 0.195);
    shin.rotation.x = 0.08;
    shin.castShadow = true;

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 10), shoeMat);
    shoe.scale.set(0.92, 0.6, 1.28);
    shoe.position.set(side * 0.092, 0.16, 0.225);
    shoe.castShadow = true;

    group.add(thigh, shin, shoe);
  });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.195, 0.22, 10, 18), shirt);
  torso.scale.set(1.06, 1, 0.84);
  torso.position.set(0, 0.72, 0);
  torso.rotation.x = 0.08;
  torso.castShadow = true;

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.098, 0.018, 10, 22),
    materials.creamMat
  );
  collar.rotation.x = Math.PI / 2 + 0.08;
  collar.position.set(0, 0.92, 0.02);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.076, 0.075, 14), skin);
  neck.position.set(0, 0.97, 0.022);

  const head = new THREE.Group();
  head.position.set(0, 1.18, 0.04);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205, 26, 22), skin);
  skull.scale.set(0.98, 1.03, 0.96);
  skull.castShadow = true;
  head.add(skull);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.213, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.set(0, 0.02, -0.014);
  hairCap.rotation.x = -0.18;
  hairCap.castShadow = true;
  head.add(hairCap);

  if (spec.hairStyle === "curls") {
    [[-0.15, 0.09, 0.04], [0.15, 0.09, 0.04], [-0.1, 0.16, 0.09], [0.1, 0.16, 0.09], [0, 0.18, 0.11]].forEach(function (p) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), hairMat);
      puff.position.set(p[0], p[1], p[2]);
      head.add(puff);
    });
  } else if (spec.hairStyle === "puffs") {
    // Twin hair puffs — reads clearly as a little girl silhouette
    [-1, 1].forEach(function (side) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), hairMat);
      puff.position.set(side * 0.17, 0.12, -0.02);
      puff.castShadow = true;
      head.add(puff);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.06, 8), hairMat);
      stem.position.set(side * 0.12, 0.06, -0.01);
      stem.rotation.z = -side * 0.55;
      head.add(stem);
    });
  } else if (spec.hairStyle === "ponytail") {
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), hairMat);
    fringe.scale.set(1.2, 0.38, 0.5);
    fringe.position.set(0.02, 0.12, 0.14);
    head.add(fringe);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 6, 12), hairMat);
    tail.position.set(0, 0.02, -0.2);
    tail.rotation.x = 0.55;
    tail.castShadow = true;
    head.add(tail);
    const tie = new THREE.Mesh(
      new THREE.TorusGeometry(0.035, 0.012, 8, 14),
      new THREE.MeshStandardMaterial({ color: spec.hairTie || 0xc45b7a, roughness: 0.55 })
    );
    tie.position.set(0, 0.08, -0.14);
    tie.rotation.y = Math.PI / 2;
    head.add(tie);
  } else if (spec.hairStyle === "long") {
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), hairMat);
    fringe.scale.set(1.25, 0.4, 0.54);
    fringe.position.set(0, 0.12, 0.14);
    head.add(fringe);
    [-1, 1].forEach(function (side) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.2, 6, 12), hairMat);
      lock.position.set(side * 0.14, -0.06, -0.02);
      lock.rotation.z = side * 0.12;
      lock.castShadow = true;
      head.add(lock);
    });
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), hairMat);
    back.scale.set(1.05, 1.15, 0.7);
    back.position.set(0, -0.02, -0.12);
    head.add(back);
  } else {
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), hairMat);
    fringe.scale.set(1.25, 0.4, 0.54);
    fringe.position.set(spec.hairStyle === "parted" ? 0.028 : 0, 0.125, 0.145);
    head.add(fringe);
  }

  [-1, 1].forEach(function (side) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), skin);
    ear.scale.set(0.55, 0.9, 0.75);
    ear.position.set(side * 0.196, -0.01, 0);

    const white = new THREE.Mesh(new THREE.SphereGeometry(0.029, 12, 10), eyeWhite);
    white.scale.set(1, 1.08, 0.6);
    white.position.set(side * 0.071, 0.014, 0.18);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), irisMat);
    pupil.position.set(side * 0.069, 0.011, 0.195);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.038, 4, 8), hairMat);
    brow.rotation.z = Math.PI / 2 - side * 0.11;
    brow.position.set(side * 0.071, 0.062, 0.186);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), blush);
    cheek.scale.set(1.15, 0.7, 0.4);
    cheek.position.set(side * 0.114, -0.04, 0.168);

    head.add(ear, white, pupil, brow, cheek);
  });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 8), skin);
  nose.scale.set(1, 0.85, 0.9);
  nose.position.set(0, -0.018, 0.2);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 8, 18, Math.PI), irisMat);
  smile.position.set(0, -0.062, 0.182);
  smile.rotation.z = Math.PI;
  smile.rotation.x = 0.2;
  head.add(nose, smile);

  function makeArm(side) {
    const armPivot = new THREE.Group();
    // Shoulder. Arms hang close to the torso and bend forward toward the table.
    armPivot.position.set(side * 0.168, 0.835, 0.012);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.12, 6, 12), shirt);
    sleeve.position.set(side * 0.012, -0.125, 0.028);
    sleeve.rotation.z = side * 0.08;
    sleeve.rotation.x = -0.32;
    sleeve.castShadow = true;

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.13, 6, 12), skin);
    forearm.position.set(side * 0.016, -0.232, 0.095);
    forearm.rotation.z = -side * 0.05;
    forearm.rotation.x = -0.78;
    forearm.castShadow = true;

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), skin);
    hand.scale.set(1, 0.62, 1.12);
    hand.position.set(side * 0.018, -0.268, 0.165);
    hand.castShadow = true;

    armPivot.add(sleeve, forearm, hand);
    return armPivot;
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  group.add(hips, torso, collar, neck, head, leftArm, rightArm);
  group.scale.setScalar(scale);
  group.userData.head = head;
  group.userData.leftArm = leftArm;
  group.userData.rightArm = rightArm;
  return group;
}

export function makeCandy(colorHex, radius = 0.026) {
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.34 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.7, radius * 0.85, radius * 1.7), mat);
  m.castShadow = true;
  return m;
}

/** Seat a single participant at the near edge of the table, facing the apparatus. */
export function seatChildForPov(childSeat, z = 0.7) {
  childSeat.position.set(0, 0, z);
  childSeat.rotation.y = Math.PI;
}

/**
 * The participant stays visible in the chair. Cameras sit behind that seat
 * so the child is in the frame instead of the lens sitting inside their head.
 */
export function enableChildPov(child) {
  if (child) child.visible = true;
}

/** Over the seated child's shoulder, offset so the sight line misses their head. */
export const childPov = {
  overview: { pos: [1.08, 2.18, 1.78], look: [-0.02, 0.6, -0.02] },
  left: { pos: [-1.06, 2.12, 1.7], look: [0.04, 0.6, -0.02] },
  right: { pos: [1.14, 2.12, 1.7], look: [-0.04, 0.6, -0.02] },
  close: { pos: [0.96, 2.02, 1.5], look: [-0.02, 0.58, 0] }
};

export function tagInspectable(rootObj, id, title, description, focusPos, focusLook, onTrigger) {
  const entry = {
    id: id,
    root: rootObj,
    title: title,
    description: description,
    focusPos: focusPos,
    focusLook: focusLook,
    onTrigger: onTrigger || null
  };
  rootObj.traverse(function (node) {
    node.userData.inspectEntry = entry;
  });
  return entry;
}
