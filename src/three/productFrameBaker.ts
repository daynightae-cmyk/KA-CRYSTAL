import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CrystalMaterialSet,
  buildLedBaseRingGroup,
} from './crystalModels';

export type PortraitMotif = 'family' | 'couple' | 'portrait' | 'crest' | 'skyline';

export interface BakeTargetSpec {
  slug: string;
  motif: PortraitMotif;
  withLedBase: boolean;
  innerBox: { width: number; height: number; depth: number; centerY: number };
  dualPlane?: boolean;
  buildCustomCrystal: (mats: CrystalMaterialSet) => { root: THREE.Group; pedestalOffsetY: number };
}

const MM = 0.01;

function createArrisLines(
  geometry: THREE.BufferGeometry,
  material: THREE.LineBasicMaterial,
  thresholdAngle = 22
): THREE.LineSegments {
  const edgesGeom = new THREE.EdgesGeometry(geometry, thresholdAngle);
  const lines = new THREE.LineSegments(edgesGeom, material);
  lines.renderOrder = 3;
  return lines;
}

function groundCenterGeometry(geom: THREE.BufferGeometry): THREE.BufferGeometry {
  geom.computeBoundingBox();
  if (geom.boundingBox) {
    const cx = (geom.boundingBox.min.x + geom.boundingBox.max.x) / 2;
    const cz = (geom.boundingBox.min.z + geom.boundingBox.max.z) / 2;
    const minY = geom.boundingBox.min.y;
    geom.translate(-cx, -minY, -cz);
  }
  geom.computeVertexNormals();
  return geom;
}

function addCrystalPart(
  group: THREE.Group,
  geom: THREE.BufferGeometry,
  mats: CrystalMaterialSet,
  arrisThreshold = 22
): THREE.Mesh {
  const mesh = new THREE.Mesh(geom, mats.crystal);
  mesh.renderOrder = 2;
  mesh.add(createArrisLines(geom, mats.arris, arrisThreshold));
  group.add(mesh);
  return mesh;
}

function buildBlockGeometry(
  wMm: number,
  hMm: number,
  dMm: number,
  cornerCutMm: number,
  bevelMm: number
): THREE.BufferGeometry {
  const w = wMm * MM;
  const h = hMm * MM;
  const d = dMm * MM;
  const c = cornerCutMm * MM;
  const b = bevelMm * MM;
  const hw = w / 2 - b;
  const hd = Math.max(0.02, d - 2 * b);

  const shape = new THREE.Shape();
  if (c > 0.0001) {
    shape.moveTo(-hw + c, 0);
    shape.lineTo(hw - c, 0);
    shape.lineTo(hw, c);
    shape.lineTo(hw, h - 2 * b - c);
    shape.lineTo(hw - c, h - 2 * b);
    shape.lineTo(-hw + c, h - 2 * b);
    shape.lineTo(-hw, h - 2 * b - c);
    shape.lineTo(-hw, c);
    shape.closePath();
  } else {
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, h - 2 * b);
    shape.lineTo(-hw, h - 2 * b);
    shape.closePath();
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: hd,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 8,
  });
  return groundCenterGeometry(geom);
}

function buildFacetedGeometrySet(
  wMm: number,
  hMm: number,
  dMm: number,
  mats: CrystalMaterialSet
): THREE.Group {
  const group = new THREE.Group();
  const baseH = hMm * 0.75 * MM;
  const crownH = hMm * 0.25 * MM;
  const rx = (wMm / 2) * MM;
  const rz = (dMm / 2) * MM;

  const shape = new THREE.Shape();
  const pts: [number, number][] = [
    [-rx * 0.56, -rz],
    [rx * 0.56, -rz],
    [rx, -rz * 0.42],
    [rx, rz * 0.42],
    [rx * 0.56, rz],
    [-rx * 0.56, rz],
    [-rx, rz * 0.42],
    [-rx, -rz * 0.42],
  ];
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();

  const body = new THREE.ExtrudeGeometry(shape, {
    depth: baseH,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  body.rotateX(-Math.PI / 2);
  groundCenterGeometry(body);
  addCrystalPart(group, body, mats, 20);

  const crown = new THREE.CylinderGeometry(rx * 0.36, rx * 0.96, crownH, 8, 1);
  crown.rotateY(Math.PI / 8);
  crown.scale(1, 1, rz / rx);
  groundCenterGeometry(crown);
  crown.translate(0, baseH - 0.004, 0);
  addCrystalPart(group, crown, mats, 20);
  return group;
}

function buildHeartGeometry(wMm: number, hMm: number, dMm: number): THREE.BufferGeometry {
  const w = wMm * MM;
  const h = hMm * MM;
  const depth = dMm * MM;
  const hw = w / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-0.08, 0);
  shape.lineTo(0.08, 0);
  shape.bezierCurveTo(hw * 0.92, h * 0.24, hw * 1.15, h * 0.58, hw * 0.72, h * 0.86);
  shape.bezierCurveTo(hw * 0.44, h * 1.02, hw * 0.16, h * 0.88, 0.025, h * 0.72);
  shape.quadraticCurveTo(0, h * 0.695, -0.025, h * 0.72);
  shape.bezierCurveTo(-hw * 0.16, h * 0.88, -hw * 0.44, h * 1.02, -hw * 0.72, h * 0.86);
  shape.bezierCurveTo(-hw * 1.15, h * 0.58, -hw * 0.92, h * 0.24, -0.08, 0);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, depth - 0.018),
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 32,
  });
  return groundCenterGeometry(geom);
}

function buildPendantGeometry(wMm: number, hMm: number, dMm: number): THREE.BufferGeometry {
  const w = wMm * MM;
  const h = hMm * MM;
  const d = (dMm - 2) * MM;
  const r = 8 * MM;
  const hw = w / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, h - r);
  shape.quadraticCurveTo(hw, h, hw - r, h);
  shape.lineTo(-hw + r, h);
  shape.quadraticCurveTo(-hw, h, -hw, h - r);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, h - 9 * MM, 2.2 * MM, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 16,
  });
  return groundCenterGeometry(geom);
}

function addSilkCordLoop(group: THREE.Group, holeY: number, mats: CrystalMaterialSet) {
  const loopGeom = new THREE.TorusGeometry(0.11, 0.0075, 10, 32, Math.PI * 1.65);
  loopGeom.rotateZ(Math.PI * 0.18);
  const loopMesh = new THREE.Mesh(loopGeom, mats.goldMetal);
  loopMesh.position.set(0, holeY + 0.11, 0);
  group.add(loopMesh);

  const ringGeom = new THREE.TorusGeometry(0.028, 0.005, 8, 24);
  const ringMesh = new THREE.Mesh(ringGeom, mats.goldMetal);
  ringMesh.position.set(0, holeY + 0.015, 0);
  group.add(ringMesh);
}

function buildKeychainGeometry(wMm: number, hMm: number, dMm: number): THREE.BufferGeometry {
  const w = wMm * MM;
  const h = hMm * MM;
  const d = (dMm - 2) * MM;
  const hw = w / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, h - 9 * MM);
  shape.quadraticCurveTo(hw, h, hw - 9 * MM, h);
  shape.lineTo(-hw, h);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(-hw + 7.5 * MM, h - 7.5 * MM, 2.4 * MM, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 14,
  });
  return groundCenterGeometry(geom);
}

export const BAKE_SPECS: BakeTargetSpec[] = [
  {
    slug: 'car-crystal-mini',
    motif: 'portrait',
    withLedBase: false,
    innerBox: { width: 0.28, height: 0.36, depth: 0.11, centerY: 0.31 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      const body = buildPendantGeometry(40, 60, 20);
      body.translate(0, 0.04, 0);
      addCrystalPart(root, body, mats);
      addSilkCordLoop(root, 0.55, mats);
      return { root, pedestalOffsetY: 0.04 };
    },
  },
  {
    slug: 'car-crystal-duo',
    motif: 'couple',
    withLedBase: false,
    dualPlane: true,
    innerBox: { width: 0.36, height: 0.50, depth: 0.16, centerY: 0.42 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      const body = buildPendantGeometry(50, 80, 25);
      body.translate(0, 0.04, 0);
      addCrystalPart(root, body, mats);
      addSilkCordLoop(root, 0.74, mats);
      return { root, pedestalOffsetY: 0.04 };
    },
  },
  {
    slug: 'car-crystal-gold-edge',
    motif: 'portrait',
    withLedBase: false,
    innerBox: { width: 0.28, height: 0.36, depth: 0.11, centerY: 0.31 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      const body = buildPendantGeometry(40, 60, 20);
      body.translate(0, 0.04, 0);
      const mesh = addCrystalPart(root, body, mats);
      const goldEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(body, 18),
        new THREE.LineBasicMaterial({ color: 0xf1dca8, transparent: true, opacity: 0.85 })
      );
      mesh.add(goldEdges);
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.412, 0.016, 0.212),
        mats.goldMetal
      );
      trim.position.set(0, 0.048, 0);
      root.add(trim);
      addSilkCordLoop(root, 0.55, mats);
      return { root, pedestalOffsetY: 0.04 };
    },
  },
  {
    slug: 'keychain-crystal-mini',
    motif: 'portrait',
    withLedBase: false,
    innerBox: { width: 0.20, height: 0.26, depth: 0.09, centerY: 0.23 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      const body = buildKeychainGeometry(30, 45, 15);
      addCrystalPart(root, body, mats);
      const splitRing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.008, 10, 32), mats.goldMetal);
      splitRing.position.set(-0.095, 0.45, 0);
      splitRing.rotation.y = Math.PI * 0.2;
      root.add(splitRing);
      return { root, pedestalOffsetY: 0 };
    },
  },
  {
    slug: 'keychain-crystal-light',
    motif: 'portrait',
    withLedBase: false,
    innerBox: { width: 0.23, height: 0.29, depth: 0.11, centerY: 0.25 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      const body = buildKeychainGeometry(35, 50, 18);
      addCrystalPart(root, body, mats);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 24), mats.goldMetal);
      cap.position.set(-0.08, 0.54, 0);
      root.add(cap);
      const ledRing = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.014, 24), mats.ledDiffuser);
      ledRing.position.set(-0.08, 0.495, 0);
      root.add(ledRing);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.007, 10, 28), mats.goldMetal);
      ring.position.set(-0.08, 0.62, 0);
      root.add(ring);
      return { root, pedestalOffsetY: 0 };
    },
  },
  {
    slug: 'crystal-block-50',
    motif: 'portrait',
    withLedBase: false,
    innerBox: { width: 0.34, height: 0.34, depth: 0.28, centerY: 0.25 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      addCrystalPart(root, buildBlockGeometry(50, 50, 50, 1.5, 0.6), mats);
      return { root, pedestalOffsetY: 0 };
    },
  },
  {
    slug: 'crystal-block-100',
    motif: 'family',
    withLedBase: false,
    innerBox: { width: 0.56, height: 0.72, depth: 0.24, centerY: 0.50 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      addCrystalPart(root, buildBlockGeometry(75, 100, 40, 2, 0.6), mats);
      return { root, pedestalOffsetY: 0 };
    },
  },
  {
    slug: 'crystal-block-130',
    motif: 'family',
    withLedBase: false,
    innerBox: { width: 0.66, height: 0.94, depth: 0.28, centerY: 0.65 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      addCrystalPart(root, buildBlockGeometry(90, 130, 50, 9, 1.0), mats);
      return { root, pedestalOffsetY: 0 };
    },
  },
  {
    slug: 'crystal-block-150',
    motif: 'family',
    withLedBase: false,
    innerBox: { width: 0.76, height: 1.10, depth: 0.34, centerY: 0.75 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      addCrystalPart(root, buildBlockGeometry(100, 150, 60, 4, 0.6), mats);
      return { root, pedestalOffsetY: 0 };
    },
  },
  {
    slug: 'crystal-heart-80',
    motif: 'couple',
    withLedBase: false,
    innerBox: { width: 0.44, height: 0.42, depth: 0.22, centerY: 0.37 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      addCrystalPart(root, buildHeartGeometry(80, 70, 40), mats, 38);
      return { root, pedestalOffsetY: 0 };
    },
  },
  {
    slug: 'crystal-diamond-90',
    motif: 'couple',
    withLedBase: false,
    innerBox: { width: 0.54, height: 0.60, depth: 0.28, centerY: 0.44 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      root.add(buildFacetedGeometrySet(90, 90, 50, mats));
      return { root, pedestalOffsetY: 0 };
    },
  },
  {
    slug: 'led-crystal-cube-100',
    motif: 'family',
    withLedBase: true,
    innerBox: { width: 0.58, height: 0.74, depth: 0.28, centerY: 0.50 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      const base = buildLedBaseRingGroup(mats, true, 0xf1dca8);
      base.scale.set(0.86, 1, 0.86);
      root.add(base);
      const block = buildBlockGeometry(80, 100, 50, 2.5, 0.7);
      block.translate(0, 0.12, 0);
      addCrystalPart(root, block, mats);
      return { root, pedestalOffsetY: 0.12 };
    },
  },
  {
    slug: 'led-crystal-facet-130',
    motif: 'family',
    withLedBase: true,
    innerBox: { width: 0.66, height: 0.88, depth: 0.34, centerY: 0.62 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      const base = buildLedBaseRingGroup(mats, true, 0xf1dca8);
      root.add(base);
      const crystal = buildFacetedGeometrySet(100, 130, 60, mats);
      crystal.position.y = 0.12;
      root.add(crystal);
      return { root, pedestalOffsetY: 0.12 };
    },
  },
  {
    slug: 'led-crystal-rotating',
    motif: 'family',
    withLedBase: true,
    innerBox: { width: 0.80, height: 1.12, depth: 0.40, centerY: 0.78 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      const lowerBase = buildLedBaseRingGroup(mats, true, 0xf1dca8);
      lowerBase.scale.set(1.22, 1.15, 1.22);
      root.add(lowerBase);
      const upperTurntable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.61, 0.045, 56),
        mats.goldMetal
      );
      upperTurntable.position.y = 0.155;
      root.add(upperTurntable);

      const crystal = buildFacetedGeometrySet(120, 160, 70, mats);
      crystal.position.y = 0.178;
      root.add(crystal);
      return { root, pedestalOffsetY: 0.178 };
    },
  },
  {
    slug: 'corporate-award-apex',
    motif: 'crest',
    withLedBase: false,
    innerBox: { width: 0.36, height: 0.74, depth: 0.18, centerY: 0.58 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      const foot = buildBlockGeometry(62, 16, 42, 0, 0.8);
      addCrystalPart(root, foot, mats);

      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.012), mats.goldMetal);
      plate.position.set(0, 0.08, 0.214);
      root.add(plate);

      const shape = new THREE.Shape();
      shape.moveTo(-27 * MM, 0);
      shape.lineTo(27 * MM, 0);
      shape.lineTo(17 * MM, 86 * MM);
      shape.lineTo(-19 * MM, 106 * MM);
      shape.closePath();

      const blade = new THREE.ExtrudeGeometry(shape, {
        depth: 32 * MM,
        steps: 1,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      groundCenterGeometry(blade);
      blade.translate(0, 15 * MM, 0);
      addCrystalPart(root, blade, mats);
      return { root, pedestalOffsetY: 0 };
    },
  },
  {
    slug: 'corporate-desk-cube',
    motif: 'crest',
    withLedBase: false,
    innerBox: { width: 0.48, height: 0.48, depth: 0.24, centerY: 0.35 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      addCrystalPart(root, buildBlockGeometry(70, 70, 40, 3.5, 0.9), mats);
      return { root, pedestalOffsetY: 0 };
    },
  },
  {
    slug: 'corporate-plaque-large',
    motif: 'skyline',
    withLedBase: false,
    innerBox: { width: 1.28, height: 0.48, depth: 0.26, centerY: 0.36 },
    buildCustomCrystal: (mats) => {
      const root = new THREE.Group();
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.07, 0.64), mats.matteBlackBox);
      plinth.position.y = 0.035;
      root.add(plinth);
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.012, 0.62), mats.goldMetal);
      goldTrim.position.y = 0.073;
      root.add(goldTrim);

      const slab = buildBlockGeometry(180, 70, 50, 4, 1.0);
      slab.translate(0, 0.078, 0);
      addCrystalPart(root, slab, mats);
      return { root, pedestalOffsetY: 0.078 };
    },
  },
];

function createMarbleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#08080a';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 40; i++) {
    const x = (i * 97) % 512;
    const y = (i * 151) % 512;
    const g = ctx.createRadialGradient(x, y, 4, x, y, 90);
    g.addColorStop(0, 'rgba(32, 30, 34, 0.16)');
    g.addColorStop(1, 'rgba(8, 8, 10, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }

  const drawVein = (sx: number, sy: number, color: string, lw: number, seed: number) => {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    let x = sx;
    let y = sy;
    for (let s = 0; s < 14; s++) {
      x += Math.sin(seed + s * 1.1) * 32 + 28;
      y += Math.cos(seed * 2 + s * 0.9) * 26 + 14;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();
  };

  drawVein(20, 40, 'rgba(200, 169, 106, 0.22)', 1.2, 1.3);
  drawVein(120, 10, 'rgba(241, 220, 168, 0.14)', 0.8, 3.7);
  drawVein(-20, 260, 'rgba(232, 237, 242, 0.14)', 0.9, 5.1);
  drawVein(40, 380, 'rgba(200, 169, 106, 0.18)', 1.0, 7.4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function paintMotifCanvas(motif: PortraitMotif): HTMLCanvasElement {
  const size = 180;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const drawFigure = (cx: number, cy: number, headR: number, shoulderW: number, bright = 1) => {
    const sg = ctx.createRadialGradient(
      cx,
      cy + headR * 2.2,
      headR * 0.2,
      cx,
      cy + headR * 2.5,
      shoulderW * 0.95
    );
    sg.addColorStop(0, `rgba(255,255,255,${0.85 * bright})`);
    sg.addColorStop(0.55, `rgba(180,180,180,${0.48 * bright})`);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(cx, cy + headR * 2.45, shoulderW, headR * 1.65, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(cx + shoulderW, size);
    ctx.lineTo(cx - shoulderW, size);
    ctx.closePath();
    ctx.fill();

    const hg = ctx.createRadialGradient(
      cx - headR * 0.22,
      cy - headR * 0.22,
      headR * 0.12,
      cx,
      cy,
      headR * 1.15
    );
    hg.addColorStop(0, `rgba(255,255,255,${0.98 * bright})`);
    hg.addColorStop(0.55, `rgba(210,210,210,${0.72 * bright})`);
    hg.addColorStop(0.88, `rgba(110,110,110,${0.32 * bright})`);
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(cx, cy, headR * 0.85, headR * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  if (motif === 'family') {
    drawFigure(108, 62, 17, 38, 0.96);
    drawFigure(68, 68, 15, 34, 0.90);
    drawFigure(88, 108, 12.5, 28, 1.0);
  } else if (motif === 'couple') {
    drawFigure(66, 70, 17, 36, 0.95);
    drawFigure(114, 72, 16, 34, 0.92);
  } else if (motif === 'portrait') {
    drawFigure(90, 66, 22, 46, 1.0);
  } else if (motif === 'crest') {
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(90, 26);
    ctx.lineTo(138, 76);
    ctx.lineTo(90, 126);
    ctx.lineTo(42, 76);
    ctx.closePath();
    ctx.stroke();

    const cg = ctx.createRadialGradient(90, 76, 4, 90, 76, 42);
    cg.addColorStop(0, 'rgba(255,255,255,0.95)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(90, 76, 40, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(235,235,235,0.85)';
    ctx.fillRect(46, 142, 88, 5);
    ctx.fillStyle = 'rgba(170,170,170,0.65)';
    ctx.fillRect(62, 154, 56, 3);
  } else if (motif === 'skyline') {
    const towers = [
      { x: 24, w: 16, h: 62 },
      { x: 46, w: 18, h: 86 },
      { x: 70, w: 14, h: 110 },
      { x: 86, w: 12, h: 142 },
      { x: 102, w: 18, h: 98 },
      { x: 126, w: 16, h: 74 },
      { x: 146, w: 14, h: 52 },
    ];
    for (const t of towers) {
      const grad = ctx.createLinearGradient(t.x, 162 - t.h, t.x + t.w, 162);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.7, 'rgba(185,185,185,0.58)');
      grad.addColorStop(1, 'rgba(90,90,90,0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(t.x, 162 - t.h, t.w, t.h);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(t.x, 162 - t.h, t.w, t.h);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.98)';
    ctx.fillRect(91, 8, 2, 16);
  }

  return c;
}

function buildEngravedPointCloud(spec: BakeTargetSpec, pedestalOffsetY: number): THREE.Points {
  const motifCanvas = paintMotifCanvas(spec.motif);
  const ctx = motifCanvas.getContext('2d', { willReadFrequently: true })!;
  const grid = motifCanvas.width;
  const pixels = ctx.getImageData(0, 0, grid, grid).data;

  const box = spec.innerBox;
  const positions: number[] = [];
  const lums: number[] = [];

  const planes = spec.dualPlane ? [-0.28 * box.depth, 0.28 * box.depth] : [0];
  const step = spec.dualPlane ? 2 : 1;

  for (let py = 0; py < grid; py += step) {
    for (let px = 0; px < grid; px += step) {
      const idx = (py * grid + px) * 4;
      const lum = pixels[idx] / 255;
      if (lum < 0.08) continue;

      const u = px / (grid - 1) - 0.5;
      const v = 0.5 - py / (grid - 1);
      const h1 = Math.sin(px * 12.9898 + py * 78.233) * 43758.5453;
      const jit = h1 - Math.floor(h1);

      if (spec.slug === 'crystal-heart-80') {
        const hx = u * 2.2;
        const hy = (v + 0.05) * 2.3;
        if (Math.pow(hx * hx + hy * hy - 1, 3) - hx * hx * Math.pow(hy, 3) > 0.08) continue;
      }

      for (const zPlane of planes) {
        const x = u * box.width + (jit - 0.5) * 0.005;
        const y = box.centerY + pedestalOffsetY * 0.05 + v * box.height + (jit - 0.5) * 0.005;
        const relief = (lum - 0.35) * box.depth * (spec.dualPlane ? 0.32 : 0.72);
        const z = zPlane + relief + (jit - 0.5) * box.depth * 0.16;
        positions.push(x, y, z);
        lums.push(Math.min(1, 0.35 + lum * 0.85));
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geom.setAttribute('aLum', new THREE.BufferAttribute(new Float32Array(lums), 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColorWarm: { value: new THREE.Color(0xf7e3bb) },
      uColorGold: { value: new THREE.Color(0xc8a96a) },
      uPointSize: { value: 2.35 },
    },
    vertexShader: `
      attribute float aLum;
      uniform float uPointSize;
      varying float vLum;
      void main() {
        vLum = aLum;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = max(0.85, -mv.z);
        gl_PointSize = clamp((uPointSize * (0.75 + aLum * 0.75)) / dist, 1.2, 4.5);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorWarm;
      uniform vec3 uColorGold;
      varying float vLum;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float radial = smoothstep(0.5, 0.06, d);
        vec3 col = mix(uColorGold, uColorWarm, vLum);
        gl_FragColor = vec4(col, radial * vLum * 0.72);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const pts = new THREE.Points(geom, mat);
  pts.renderOrder = 1;
  return pts;
}

function buildStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new RoomEnvironment();
  envScene.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
      child.material.color.multiplyScalar(0.16);
      child.material.color.lerp(new THREE.Color(0xf1dca8), 0.32);
    } else if (child instanceof THREE.Light) {
      child.intensity *= 0.25;
      child.color.setHex(0xffe2b8);
    }
  });

  const softbox = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 4.2),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xffe7c2).multiplyScalar(2.8),
      side: THREE.DoubleSide,
    })
  );
  softbox.position.set(-5.2, 5.2, 4.0);
  softbox.lookAt(0, 0.8, 0);
  envScene.add(softbox);

  const rimStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 7.5),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xffd28f).multiplyScalar(3.4),
      side: THREE.DoubleSide,
    })
  );
  rimStrip.position.set(5.4, 2.1, 1.2);
  rimStrip.lookAt(0, 0.8, 0);
  envScene.add(rimStrip);

  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.dispose();
  pmrem.dispose();
  return rt.texture;
}

function createStudioBackdropTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext('2d')!;
  const bg = ctx.createRadialGradient(256, 260, 20, 256, 300, 390);
  bg.addColorStop(0, '#161519');
  bg.addColorStop(0.5, '#0b0b0e');
  bg.addColorStop(1, '#050506');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 640);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(0,0,0,0.88)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.38)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface RenderedFrameSet {
  sample: { name: string; dataUrl: string }[];
  products: { slug: string; angle: 'a' | 'b' | 'c' | 'd'; dataUrl: string }[];
}

export function bakeAllProductFrames(): RenderedFrameSet {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(1);

  const envTex = buildStudioEnvironment(renderer);
  const bgTex = createStudioBackdropTexture();
  const marbleTex = createMarbleTexture();
  const shadowTex = createContactShadowTexture();

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf0f6,
    metalness: 0.02,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.22,
    envMapIntensity: 2.35,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffe9c4),
    side: THREE.FrontSide,
    depthWrite: false,
  });

  const arrisMat = new THREE.LineBasicMaterial({
    color: 0xf6e6c4,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8a96a,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.2,
    envMapIntensity: 1.45,
  });

  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: 0x0b0b0d,
    metalness: 0.08,
    roughness: 0.82,
    envMapIntensity: 0.6,
  });

  const ledDiffuserMat = new THREE.MeshStandardMaterial({
    color: 0xf1dca8,
    emissive: 0xf1dca8,
    emissiveIntensity: 0.72,
    roughness: 0.28,
    metalness: 0.1,
  });

  const mats: CrystalMaterialSet = {
    crystal: crystalMat,
    arris: arrisMat,
    goldMetal: goldMat,
    matteBlackBox: matteBlackMat,
    ledDiffuser: ledDiffuserMat,
  };

  const renderForTarget = (
    spec: BakeTargetSpec,
    width: number,
    height: number,
    azimuthDeg: number,
    elevDeg: number,
    macroTopCorner = false
  ): string => {
    renderer.setSize(width, height, false);
    const scene = new THREE.Scene();
    scene.background = bgTex;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(macroTopCorner ? 24 : 31, width / height, 0.05, 30);

    const keyLight = new THREE.DirectionalLight(0xffe2b8, 2.3);
    keyLight.position.set(-2.5, 3.3, 2.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffcf8a, 2.6);
    rimLight.position.set(2.9, 1.8, -1.3);
    scene.add(rimLight);

    const coolFill = new THREE.DirectionalLight(0xdfe9ff, 0.24);
    coolFill.position.set(1.6, -0.6, 2.3);
    scene.add(coolFill);

    const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x050506, 0.18);
    scene.add(hemi);

    if (spec.withLedBase) {
      const ledUp = new THREE.PointLight(0xffcf8a, 2.2, 3.0, 1.8);
      ledUp.position.set(0, 0.24, 0.22);
      scene.add(ledUp);
    }

    const marbleSlab = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.48, 0.18, 64),
      new THREE.MeshPhysicalMaterial({
        map: marbleTex,
        roughness: 0.22,
        metalness: 0.05,
        clearcoat: 0.72,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.9,
      })
    );
    marbleSlab.position.y = -0.09;
    scene.add(marbleSlab);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.002;
    scene.add(shadowPlane);

    if (spec.withLedBase) {
      const glowRing = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.95, 48),
        new THREE.MeshBasicMaterial({
          color: 0xf1dca8,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        })
      );
      glowRing.rotation.x = -Math.PI / 2;
      glowRing.position.y = 0.004;
      scene.add(glowRing);
    }

    const built = spec.buildCustomCrystal(mats);
    const pointCloud = buildEngravedPointCloud(spec, built.pedestalOffsetY);
    built.root.add(pointCloud);
    scene.add(built.root);

    const box = new THREE.Box3().setFromObject(built.root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const az = (azimuthDeg * Math.PI) / 180;
    const el = (elevDeg * Math.PI) / 180;

    if (macroTopCorner) {
      const lookTarget = new THREE.Vector3(size.x * 0.12, center.y + size.y * 0.2, 0);
      const dist = Math.max(size.x, size.y, 0.45) * 1.15;
      camera.position.set(
        lookTarget.x + Math.sin(az) * Math.cos(el) * dist,
        lookTarget.y + Math.sin(el) * dist,
        lookTarget.z + Math.cos(az) * Math.cos(el) * dist
      );
      camera.lookAt(lookTarget);
    } else {
      const vFov = (camera.fov * Math.PI) / 180;
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const fitH = (size.y * 0.5) / Math.tan(vFov / 2);
      const fitW = (Math.max(size.x, size.z) * 0.5) / Math.tan(hFov / 2);
      const dist = Math.max(fitH, fitW, 0.55) * 1.56 + Math.max(size.x, size.z) * 0.35;

      const lookTarget = new THREE.Vector3(0, center.y - size.y * 0.04, 0);
      camera.position.set(
        Math.sin(az) * Math.cos(el) * dist,
        lookTarget.y + Math.sin(el) * dist,
        Math.cos(az) * Math.cos(el) * dist
      );
      camera.lookAt(lookTarget);
    }

    renderer.render(scene, camera);
    const dataUrl = canvas.toDataURL('image/webp', 0.80);

    built.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Points) {
        obj.geometry.dispose();
      }
    });
    marbleSlab.geometry.dispose();
    (marbleSlab.material as THREE.Material).dispose();
    shadowPlane.geometry.dispose();
    (shadowPlane.material as THREE.Material).dispose();

    return dataUrl;
  };

  const out: RenderedFrameSet = { sample: [], products: [] };

  const sampleSpec = BAKE_SPECS.find((s) => s.slug === 'led-crystal-facet-130')!;
  for (let i = 0; i < 8; i++) {
    const az = -45 + i * 45;
    out.sample.push({
      name: `0${i}`,
      dataUrl: renderForTarget(sampleSpec, 720, 900, az, 13, false),
    });
  }

  for (const spec of BAKE_SPECS) {
    out.products.push({
      slug: spec.slug,
      angle: 'a',
      dataUrl: renderForTarget(spec, 600, 750, -30, 14, false),
    });
    out.products.push({
      slug: spec.slug,
      angle: 'b',
      dataUrl: renderForTarget(spec, 600, 750, 0, 9, false),
    });
    out.products.push({
      slug: spec.slug,
      angle: 'c',
      dataUrl: renderForTarget(spec, 600, 750, 88, 8, false),
    });
    out.products.push({
      slug: spec.slug,
      angle: 'd',
      dataUrl: renderForTarget(spec, 600, 750, -22, 22, true),
    });
  }

  crystalMat.dispose();
  arrisMat.dispose();
  goldMat.dispose();
  matteBlackMat.dispose();
  ledDiffuserMat.dispose();
  envTex.dispose();
  bgTex.dispose();
  marbleTex.dispose();
  shadowTex.dispose();
  renderer.dispose();

  return out;
}
