export type MaterialKey = 'mmb' | 'xl70' | 'water'

export interface MaterialConfig {
  key: MaterialKey
  name: string
  shortName: string
  cas: string
  density: number
  pricePerKg: number
  specs: string
  householdRole: string
}

export interface AppSettings {
  materials: Record<MaterialKey, MaterialConfig>
  dropWeightGrams: number
}

export interface Recipe {
  id: string
  index: number
  category: string
  name: string
  targetStains: string
  systemType: string
  mmbPct: number
  xl70Pct: number
  usage: string
  highlights: string
  isCustom?: boolean
  createdAt?: string
}

export interface TipSection {
  heading?: string
  bullets: string[]
}

export interface TipItem {
  id: string
  title: string
  question: string
  sections: TipSection[]
}

export type MixInputMode = 'weight' | 'volume'

export interface ComponentBreakdown {
  key: MaterialKey
  name: string
  shortName: string
  pct: number
  grams: number
  density: number
  milliliters: number
  dropHint: string
  dropsCount: number | null
  pricePerKg: number
  cost: number
  costSharePct: number
}

export interface MixResult {
  mmbPct: number
  xl70Pct: number
  waterPct: number
  totalPct: number
  isValid: boolean
  totalGrams: number
  totalMilliliters: number
  theoreticalDensity: number
  ratioLabel: string
  activePct: number
  totalCost: number
  costPer100Ml: number
  costPer500Ml: number
  costPerKg: number
  mmbCostSharePct: number
  components: ComponentBreakdown[]
}

export interface TenXStockPlan {
  needed: boolean
  reasonComponent: string
  stockBatchGrams: number
  stockMmbGrams: number
  stockMmbMl: number
  stockXl70Grams: number
  stockXl70Ml: number
  stockWaterGrams: number
  stockWaterMl: number
  perBottleStockGrams: number
  perBottleStockMl: number
  perBottleWaterGrams: number
  perBottleWaterMl: number
  usesCount: number
}

export interface MotherLiquorResult {
  motherMmbPct: number
  motherXl70Pct: number
  motherWaterPct: number
  dilutionN: number
  targetBottleWeight: number
  motherGramsNeeded: number
  motherMlNeeded: number
  waterMlNeeded: number
  dilutedMmbPct: number
  dilutedXl70Pct: number
  bottleCost: number
  isMotherValid: boolean
}

export interface ReverseInventoryResult {
  ownedMaterial: 'mmb' | 'xl70'
  ownedGrams: number
  materialPct: number
  maxTotalGrams: number
  bottlesCount: number
  partnerMaterial: 'mmb' | 'xl70'
  partnerLabel: string
  partnerGrams: number
  partnerMl: number
  waterMlNeeded: number
  totalOutputMl: number
  totalOutputCost: number
  canMake: boolean
}

export interface SafetyAlert {
  id: string
  severity: 'danger' | 'warning' | 'info'
  title: string
  detail: string
}

export type MainTab = 'calc' | 'recipes' | 'materials' | 'tips'
export type CalcSubMode = 'preset' | 'diy' | 'mother' | 'reverse'
