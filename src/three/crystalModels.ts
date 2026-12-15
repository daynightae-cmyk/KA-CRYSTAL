import * as THREE from 'three';

export type CrystalModelId =
  | 'hero-block'
  | 'bevel-block'
  | 'heart'
  | 'faceted'
  | 'car-pendant'
  | 'keychain'
  | 'apex-award'
  | 'led-base'
  | 'mark-seam'
  | 'signature-box';

export interface CrystalModelSpec {
  id: CrystalModelId;
  code: string;
  nameAr: string;
  dimensionsMm: string;
  supportsEngraving: boolean;
  supportsLedBase: boolean;
  /** Engraving bounding box inside crystal (in scene units, where 100mm = 1.0 unit) */
  innerBox: {
    width: number;
    height: number;
    depth: number;
    centerY: number;
  };
}

// 100 mm = 1.0 scene unit
const MM = 0.01;

export const CRYSTAL_MODEL_SPECS: Record<CrystalModelId, CrystalModelSpec> = {
  'hero-block': {
    id: 'hero-block',
    code: 'T3D-01',
    nameAr: 'بلوك كريستال مستطيل',
    dimensionsMm: '150 × 100 × 60 mm',
    supportsEngraving: true,
    supportsLedBase: true,
    innerBox: { width: 0.72, height: 1.12, depth: 0.34, centerY: 0.75 },
  },
  'bevel-block': {
    id: 'bevel-block',
    code: 'T3D-02',
    nameAr: 'بلوك بزوايا مقطوعة',
    dimensionsMm: '130 × 90 × 50 mm',
    supportsEngraving: true,
    supportsLedBase: true,
    innerBox: { width: 0.64, height: 0.96, depth: 0.28, centerY: 0.65 },
  },
  heart: {
    id: 'heart',
    code: 'T3D-03',
    nameAr: 'قلب كريستال',
    dimensionsMm: '80 × 70 × 40 mm',
    supportsEngraving: true,
    supportsLedBase: true,
    innerBox: { width: 0.44, height: 0.44, depth: 0.2, centerY: 0.44 },
  },
  faceted: {
    id: 'faceted',
    code: 'T3D-04',
    nameAr: 'ألماسي متعدد الأوجه',
    dimensionsMm: '130 × 100 × 60 mm',
    supportsEngraving: true,
    supportsLedBase: true,
    innerBox: { width: 0.66, height: 0.88, depth: 0.34, centerY: 0.62 },
  },
  'car-pendant': {
    id: 'car-pendant',
    code: 'T3D-05',
    nameAr: 'تعليقة سيارة',
    dimensionsMm: '60 × 40 × 20 mm',
    supportsEngraving: true,
    supportsLedBase: false,
    innerBox: { width: 0.28, height: 0.36, depth: 0.1, centerY: 0.28 },
  },
  keychain: {
    id: 'keychain',
    code: 'T3D-06',
    nameAr: 'ميدالية مفاتيح',
    dimensionsMm: '45 × 30 × 15 mm',
    supportsEngraving: true,
    supportsLedBase: false,
    innerBox: { width: 0.21, height: 0.26, depth: 0.08, centerY: 0.21 },
  },
  'apex-award': {
    id: 'apex-award',
    code: 'T3D-07',
    nameAr: 'جائزة شركات Apex',
    dimensionsMm: '120 × 60 × 40 mm',
    supportsEngraving: true,
    supportsLedBase: true,
    innerBox: { width: 0.38, height: 0.78, depth: 0.2, centerY: 0.64 },
  },
  'led-base': {
    id: 'led-base',
    code: 'T3D-08',
    nameAr: 'قاعدة LED دائرية',
    dimensionsMm: 'Ø 120 × 14 mm',
    supportsEngraving: false,
    supportsLedBase: true,
    innerBox: { width: 0.6, height: 0.12, depth: 0.6, centerY: 0.08 },
  },
  'mark-seam': {
    id: 'mark-seam',
    code: 'T3D-09',
    nameAr: 'شعار خط الضوء ثلاثي الأبعاد',
    dimensionsMm: '240 mm tall',
    supportsEngraving: false,
    supportsLedBase: false,
    innerBox: { width: 0.9, height: 1.5, depth: 0.2, centerY: 1.2 },
  },
  'signature-box': {
    id: 'signature-box',
    code: 'T3D-10',
    nameAr: 'علبة توقيع الدار',
    dimensionsMm: '220 × 160 × 90 mm',
    supportsEngraving: false,
    supportsLedBase: false,
    innerBox: { width: 1.6, height: 0.7, depth: 1.1, centerY: 0.45 },
  },
};

export function studioShapeToModelId(shape: string): CrystalModelId {
  switch (shape) {
    case 'heart':
      return 'heart';
    case 'diamond':
    case 'faceted':
      return 'faceted';
    case 'round':
      return 'car-pendant';
    case 'arch':
      return 'apex-award';
    case 'rect':
    default:
      return 'hero-block';
  }
}

export function productToModelId(slug: string, collection: string): CrystalModelId {
  if (slug.includes('bevel') || slug.includes('130') && collection === 'blocks') return 'bevel-block';
  if (slug.includes('heart')) return 'heart';
  if (slug.includes('facet') || slug.includes('diamond')) return 'faceted';
  if (collection === 'car') return 'car-pendant';
  if (collection === 'key') return 'keychain';
  if (slug.includes('apex') || collection === 'corporate') {
    if (slug.includes('desk')) return 'bevel-block';
    return 'apex-award';
  }
  return 'hero-block';
}

export interface CrystalMaterialSet {
  crystal: THREE.MeshPhysicalMaterial;
  arris: THREE.LineBasicMaterial;
  goldMetal: THREE.MeshPhysicalMaterial;
  matteBlackBox: THREE.MeshStandardMaterial;
  ledDiffuser: THREE.MeshStandardMaterial;
}

/**
 * Adds a crisp planar arris highlight mesh (line-based edges catching bevels at <=45% opacity).
 */
function createArrisLines(
  geometry: THREE.BufferGeometry,
  material: THREE.LineBasicMaterial,
  thresholdAngle = 24
): THREE.LineSegments {
  const edgesGeom = new THREE.EdgesGeometry(geometry, thresholdAngle);
  const lines = new THREE.LineSegments(edgesGeom, material);
  lines.renderOrder = 3;
  return lines;
}

/**
 * Translates any geometry so its bottom sits cleanly at y=0 and X/Z are centered.
 */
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
  arrisThreshold = 24
): THREE.Mesh {
  const mesh = new THREE.Mesh(geom, mats.crystal);
  mesh.renderOrder = 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.add(createArrisLines(geom, mats.arris, arrisThreshold));
  group.add(mesh);
  return mesh;
}

/**
 * Builds chamfered/bevelled rectangular prism centered at X/Z=0 and grounded at y=0.
 */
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
  const hd = d - 2 * b;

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
    depth: Math.max(0.02, hd),
    steps: 1,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 8,
  });

  return groundCenterGeometry(geom);
}

/**
 * T3D-03 Heart Crystal (80 x 70 x 40 mm), grounded flat bottom, smooth non-crossing cleft bevel.
 */
function buildHeartGeometry(): THREE.BufferGeometry {
  const w = 78 * MM;
  const h = 72 * MM;
  const depth = 38 * MM;
  const hw = w / 2;

  const shape = new THREE.Shape();
  // Smooth continuous cubic curve with gentle central cleft tangents (no sharp cusp self-intersection)
  shape.moveTo(-0.08, 0);
  shape.lineTo(0.08, 0);
  shape.bezierCurveTo(hw * 0.92, h * 0.24, hw * 1.15, h * 0.58, hw * 0.72, h * 0.86);
  shape.bezierCurveTo(hw * 0.44, h * 1.02, hw * 0.16, h * 0.88, 0.025, h * 0.72);
  shape.quadraticCurveTo(0, h * 0.695, -0.025, h * 0.72);
  shape.bezierCurveTo(-hw * 0.16, h * 0.88, -hw * 0.44, h * 1.02, -hw * 0.72, h * 0.86);
  shape.bezierCurveTo(-hw * 1.15, h * 0.58, -hw * 0.92, h * 0.24, -0.08, 0);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 0.018,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 32,
  });

  return groundCenterGeometry(geom);
}

/**
 * T3D-04 Faceted Diamond Form (130 x 100 x 60 mm): tall octagonal architectural prism + pyramidal crown.
 */
function buildFacetedGroup(mats: CrystalMaterialSet): THREE.Group {
  const group = new THREE.Group();
  const baseH = 98 * MM;
  const crownH = 32 * MM;

  // Alternating wide & narrow octagonal profile
  const shape = new THREE.Shape();
  const rx = 50 * MM;
  const rz = 30 * MM;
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
  addCrystalPart(group, body, mats);

  // Shallow pyramidal architectural crown
  const crown = new THREE.CylinderGeometry(0.18, rx * 0.96, crownH, 8, 1);
  crown.rotateY(Math.PI / 8);
  crown.scale(1, 1, rz / rx);
  groundCenterGeometry(crown);
  crown.translate(0, baseH - 0.004, 0);
  addCrystalPart(group, crown, mats);

  return group;
}

/**
 * T3D-05 Car Pendant (60 x 40 x 20 mm) with drilled 4mm hole at top center.
 */
function buildCarPendantGeometry(): THREE.BufferGeometry {
  const w = 40 * MM;
  const h = 60 * MM;
  const d = 18 * MM;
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
  hole.absarc(0, h - 10 * MM, 2.2 * MM, 0, Math.PI * 2, true);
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

/**
 * T3D-06 Keychain Slab (45 x 30 x 15 mm) with one softly rounded top-right corner & 5mm hole.
 */
function buildKeychainGeometry(): THREE.BufferGeometry {
  const w = 30 * MM;
  const h = 45 * MM;
  const d = 14 * MM;
  const hw = w / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, h - 10 * MM);
  shape.quadraticCurveTo(hw, h, hw - 10 * MM, h);
  shape.lineTo(-hw, h);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(-hw + 8 * MM, h - 8 * MM, 2.6 * MM, 0, Math.PI * 2, true);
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

/**
 * T3D-07 Apex Award (120 x 60 x 40 mm): tapered asymmetric blade on low rectangular crystal foot.
 */
function buildApexAwardGroup(mats: CrystalMaterialSet): THREE.Group {
  const group = new THREE.Group();

  // Low rectangular optical crystal foot
  const foot = buildBlockGeometry(62, 16, 42, 0, 0.8);
  addCrystalPart(group, foot, mats);

  // Tapered blade with 45-deg cut top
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
  addCrystalPart(group, blade, mats);

  return group;
}

/**
 * T3D-08 LED Base Ring (120mm diameter x 14mm tall brushed champagne gold pedestal + recessed LED strip).
 */
export function buildLedBaseRingGroup(
  mats: CrystalMaterialSet,
  lightOn: boolean,
  kelvinHex: number
): THREE.Group {
  const group = new THREE.Group();
  const radius = 60 * MM;
  const height = 14 * MM;

  // Precision machined lathe profile with top/bottom chamfer and 3mm recessed channel
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius - 0.012, 0),
    new THREE.Vector2(radius, 0.012),
    new THREE.Vector2(radius, height - 0.012),
    new THREE.Vector2(radius - 0.012, height),
    new THREE.Vector2(radius - 0.1, height),
    new THREE.Vector2(radius - 0.1, height - 0.03),
    new THREE.Vector2(0.05, height - 0.03),
    new THREE.Vector2(0, height - 0.03),
  ];

  const baseGeom = new THREE.LatheGeometry(profile, 64);
  baseGeom.computeVertexNormals();
  const baseMesh = new THREE.Mesh(baseGeom, mats.goldMetal);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Matte obsidian inner felt/crystal pad + perimeter warm LED ring (prevents white blowout)
  const padGeom = new THREE.CircleGeometry(radius - 0.16, 48);
  padGeom.rotateX(-Math.PI / 2);
  padGeom.translate(0, height - 0.028, 0);
  const padMesh = new THREE.Mesh(padGeom, mats.matteBlackBox);
  padMesh.receiveShadow = true;
  group.add(padMesh);

  const stripGeom = new THREE.RingGeometry(radius - 0.16, radius - 0.1, 48);
  stripGeom.rotateX(-Math.PI / 2);
  stripGeom.translate(0, height - 0.024, 0);

  mats.ledDiffuser.color.setHex(lightOn ? kelvinHex : 0x1a1a1d);
  mats.ledDiffuser.emissive.setHex(lightOn ? kelvinHex : 0x000000);
  mats.ledDiffuser.emissiveIntensity = lightOn ? 0.58 : 0;

  const stripMesh = new THREE.Mesh(stripGeom, mats.ledDiffuser);
  group.add(stripMesh);

  return group;
}

/**
 * T3D-09 3D Light Seam Mark (240mm visual sculpture): slender chamfered diamond crystal frame
 * enclosing refined brushed champagne-gold K/A monogram bars and a central memory filament.
 */
function buildLightSeamMarkGroup(mats: CrystalMaterialSet): THREE.Group {
  const group = new THREE.Group();
  const h = 1.72;
  const w = 1.12;
  const barSec = 0.026;
  const cy = h * 0.5;

  const addBar = (p1: [number, number, number], p2: [number, number, number]) => {
    const a = new THREE.Vector3(...p1);
    const b = new THREE.Vector3(...p2);
    const len = a.distanceTo(b);
    const geom = new THREE.BoxGeometry(barSec, len + barSec * 0.25, barSec);
    const mesh = new THREE.Mesh(geom, mats.goldMetal);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    mesh.castShadow = true;
    group.add(mesh);
  };

  // Monogram K stem + shared diagonal seam + lower leg + A right arch + crossbar
  addBar([-0.24, cy - 0.3, 0], [-0.24, cy + 0.3, 0]);
  addBar([-0.24, cy, 0], [0.02, cy + 0.29, 0]);
  addBar([-0.24, cy, 0], [-0.01, cy - 0.29, 0]);
  addBar([0.02, cy + 0.29, 0], [0.25, cy, 0]);
  addBar([0.25, cy, 0], [0.25, cy - 0.3, 0]);
  addBar([-0.24, cy, 0], [0.25, cy, 0]);

  // Slender diamond crystal outer frame surrounding monogram
  const outerShape = new THREE.Shape();
  outerShape.moveTo(0, h);
  outerShape.lineTo(w / 2, cy);
  outerShape.lineTo(0, 0);
  outerShape.lineTo(-w / 2, cy);
  outerShape.closePath();

  const innerHole = new THREE.Path();
  const inset = 0.055;
  innerHole.moveTo(0, h - inset * 1.45);
  innerHole.lineTo(-w / 2 + inset, cy);
  innerHole.lineTo(0, inset * 1.45);
  innerHole.lineTo(w / 2 - inset, cy);
  innerHole.closePath();
  outerShape.holes.push(innerHole);

  const frameGeom = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.052,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  groundCenterGeometry(frameGeom);
  addCrystalPart(group, frameGeom, mats, 28);

  const ptGeom = new THREE.OctahedronGeometry(0.02, 1);
  const ptMesh = new THREE.Mesh(
    ptGeom,
    new THREE.MeshBasicMaterial({ color: 0xffe9c4 })
  );
  ptMesh.position.set(0.02, cy, 0);
  group.add(ptMesh);

  return group;
}

/**
 * T3D-10 Signature Box (220 x 160 x 90 mm): matte black box, 12mm lid seam, flat gold ribbon band.
 */
function buildSignatureBoxGroup(mats: CrystalMaterialSet): THREE.Group {
  const group = new THREE.Group();
  const w = 220 * MM;
  const h = 90 * MM;
  const d = 160 * MM;

  // Main base body
  const baseBody = new THREE.BoxGeometry(w, h - 0.13, d);
  const baseMesh = new THREE.Mesh(baseBody, mats.matteBlackBox);
  baseMesh.position.y = (h - 0.13) / 2;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Slightly proud lid separated by 1.5mm recessed shadow seam (12mm lid height)
  const lidGeom = new THREE.BoxGeometry(w + 0.016, 0.115, d + 0.016);
  const lidMesh = new THREE.Mesh(lidGeom, mats.matteBlackBox);
  lidMesh.position.y = h - 0.115 / 2;
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  group.add(lidMesh);

  // Single champagne-gold flat ribbon crossing the lid once
  const ribbonGeom = new THREE.BoxGeometry(0.18, h + 0.012, d + 0.022);
  const ribbonMesh = new THREE.Mesh(ribbonGeom, mats.goldMetal);
  ribbonMesh.position.set(0.32, h / 2, 0);
  group.add(ribbonMesh);

  // Crisp subtle edge highlight around lid
  group.add(createArrisLines(lidGeom, mats.arris).translateY(lidMesh.position.y));

  return group;
}

/**
 * Master procedural model builder matching T3D-01..T3D-10.
 * Pivot is strictly bottom-center (y=0).
 */
export function buildCrystalModelGroup(
  modelId: CrystalModelId,
  mats: CrystalMaterialSet,
  options: { withLedBase: boolean; lightOn: boolean; kelvinHex: number }
): { root: THREE.Group; pedestalOffsetY: number } {
  const root = new THREE.Group();
  let pedestalOffsetY = 0;

  if (options.withLedBase && CRYSTAL_MODEL_SPECS[modelId].supportsLedBase) {
    const base = buildLedBaseRingGroup(mats, options.lightOn, options.kelvinHex);
    root.add(base);
    pedestalOffsetY = 12 * MM;
  }

  const crystalContainer = new THREE.Group();
  crystalContainer.position.y = pedestalOffsetY;

  switch (modelId) {
    case 'hero-block':
      addCrystalPart(crystalContainer, buildBlockGeometry(100, 150, 60, 4, 0.5), mats);
      break;
    case 'bevel-block':
      addCrystalPart(crystalContainer, buildBlockGeometry(90, 130, 50, 10, 1.0), mats);
      break;
    case 'heart':
      addCrystalPart(crystalContainer, buildHeartGeometry(), mats, 38);
      break;
    case 'faceted':
      crystalContainer.add(buildFacetedGroup(mats));
      break;
    case 'car-pendant':
      addCrystalPart(crystalContainer, buildCarPendantGeometry(), mats);
      break;
    case 'keychain':
      addCrystalPart(crystalContainer, buildKeychainGeometry(), mats);
      break;
    case 'apex-award':
      crystalContainer.add(buildApexAwardGroup(mats));
      break;
    case 'led-base':
      crystalContainer.add(buildLedBaseRingGroup(mats, true, options.kelvinHex));
      break;
    case 'mark-seam':
      crystalContainer.add(buildLightSeamMarkGroup(mats));
      break;
    case 'signature-box':
      crystalContainer.add(buildSignatureBoxGroup(mats));
      break;
  }

  root.add(crystalContainer);
  return { root, pedestalOffsetY };
}
