import type { AppSettings, MaterialConfig, MaterialKey } from '@/types/cleanmix'

export const DEFAULT_DROP_WEIGHT = 0.035

export const DEFAULT_MATERIALS: Record<MaterialKey, MaterialConfig> = {
  mmb: {
    key: 'mmb',
    name: 'MMB (3-甲氧基-3-甲基-1-丁醇)',
    shortName: 'MMB',
    cas: '56539-66-3',
    density: 0.926,
    pricePerKg: 35.0,
    specs: '沸点~174℃ | 闭杯闪点~71℃ | 几乎无味、完全水溶',
    householdRole: '绿色两亲溶剂：负责软化溶解油脂、手汗、残胶与油墨，并防表活结块',
  },
  xl70: {
    key: 'xl70',
    name: 'XL-70 (巴斯夫 Lutensol XL 70)',
    shortName: 'XL-70',
    cas: '166736-08-9',
    density: 0.99,
    pricePerKg: 30.0,
    specs: 'HLB≈12.5 | 浊点~68-71℃ | 低泡环保非离子表活',
    householdRole: '负责破除水张力、把溶胀后的油污包裹乳化随水冲走；擦屏严格≤0.2%',
  },
  water: {
    key: 'water',
    name: '蒸馏水 / 纯净水 (推荐屈臣氏蒸馏水)',
    shortName: '蒸馏水',
    cas: '7732-18-5',
    density: 1.0,
    pricePerKg: 3.0,
    specs: 'TDS≈0 (蒸馏水) | 无钙镁矿物质残留',
    householdRole: '擦屏幕/眼镜/镜面务必用蒸馏水(防白印)；日常擦桌拖地可用家用纯净水',
  },
}

export const DEFAULT_SETTINGS: AppSettings = {
  materials: DEFAULT_MATERIALS,
  dropWeightGrams: DEFAULT_DROP_WEIGHT,
}
