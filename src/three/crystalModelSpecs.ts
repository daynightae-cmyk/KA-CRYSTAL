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
  if (slug.includes('bevel') || (slug.includes('130') && collection === 'blocks')) return 'bevel-block';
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
