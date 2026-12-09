import type {
  AppSettings,
  ComponentBreakdown,
  MixInputMode,
  MixResult,
  MotherLiquorResult,
  Recipe,
  ReverseInventoryResult,
  TenXStockPlan,
} from '@/types/cleanmix'

export function calculateMix({
  mmbPct,
  xl70Pct,
  targetAmount,
  inputMode = 'weight',
  settings,
}: {
  mmbPct: number
  xl70Pct: number
  targetAmount: number
  inputMode?: MixInputMode
  settings: AppSettings
}): MixResult {
  const safeMmb = Math.max(0, mmbPct)
  const safeXl70 = Math.max(0, xl70Pct)
  const sumActive = safeMmb + safeXl70
  const isValid = sumActive <= 1.0001 && targetAmount > 0
  const waterPct = Math.max(0, 1 - sumActive)
  const totalPct = safeMmb + safeXl70 + waterPct

  const { mmb, xl70, water } = settings.materials
  const dropW = settings.dropWeightGrams > 0 ? settings.dropWeightGrams : 0.035

  const specificVolume =
    (mmb.density > 0 ? safeMmb / mmb.density : 0) +
    (xl70.density > 0 ? safeXl70 / xl70.density : 0) +
    (water.density > 0 ? waterPct / water.density : 0)

  const totalGrams =
    targetAmount > 0
      ? inputMode === 'volume' && specificVolume > 0
        ? targetAmount / specificVolume
        : targetAmount
      : 0

  const makeDropHint = (grams: number, isWater: boolean) => {
    if (isWater) return '直接量取'
    if (grams > 0 && grams < 2) {
      const drops = Math.max(1, Math.round(grams / dropW))
      return { text: `约 ${drops} 滴`, drops }
    }
    return { text: '直接称重/量取', drops: null as number | null }
  }

  const mmbGrams = totalGrams * safeMmb
  const xl70Grams = totalGrams * safeXl70
  const waterGrams = totalGrams * waterPct

  const mmbMl = mmb.density > 0 ? mmbGrams / mmb.density : 0
  const xl70Ml = xl70.density > 0 ? xl70Grams / xl70.density : 0
  const waterMl = water.density > 0 ? waterGrams / water.density : 0

  const mmbCost = (mmbGrams * mmb.pricePerKg) / 1000
  const xl70Cost = (xl70Grams * xl70.pricePerKg) / 1000
  const waterCost = (waterGrams * water.pricePerKg) / 1000
  const totalCost = mmbCost + xl70Cost + waterCost

  const mmbHint = makeDropHint(mmbGrams, false) as { text: string; drops: number | null }
  const xl70Hint = makeDropHint(xl70Grams, false) as { text: string; drops: number | null }

  const components: ComponentBreakdown[] = [
    {
      key: 'mmb',
      name: mmb.name,
      shortName: mmb.shortName,
      pct: safeMmb,
      grams: mmbGrams,
      density: mmb.density,
      milliliters: mmbMl,
      dropHint: mmbHint.text,
      dropsCount: mmbHint.drops,
      pricePerKg: mmb.pricePerKg,
      cost: mmbCost,
      costSharePct: totalCost > 0 ? mmbCost / totalCost : 0,
    },
    {
      key: 'xl70',
      name: xl70.name,
      shortName: xl70.shortName,
      pct: safeXl70,
      grams: xl70Grams,
      density: xl70.density,
      milliliters: xl70Ml,
      dropHint: xl70Hint.text,
      dropsCount: xl70Hint.drops,
      pricePerKg: xl70.pricePerKg,
      cost: xl70Cost,
      costSharePct: totalCost > 0 ? xl70Cost / totalCost : 0,
    },
    {
      key: 'water',
      name: water.name,
      shortName: water.shortName,
      pct: waterPct,
      grams: waterGrams,
      density: water.density,
      milliliters: waterMl,
      dropHint: '直接量取',
      dropsCount: null,
      pricePerKg: water.pricePerKg,
      cost: waterCost,
      costSharePct: totalCost > 0 ? waterCost / totalCost : 0,
    },
  ]

  const totalMilliliters = mmbMl + xl70Ml + waterMl
  const theoreticalDensity = totalMilliliters > 0 ? totalGrams / totalMilliliters : 0
  const ratioLabel = safeXl70 > 0 ? `${(safeMmb / safeXl70).toFixed(2)}:1` : '纯MMB'

  return {
    mmbPct: safeMmb,
    xl70Pct: safeXl70,
    waterPct,
    totalPct,
    isValid,
    totalGrams,
    totalMilliliters,
    theoreticalDensity,
    ratioLabel,
    activePct: safeMmb + safeXl70,
    totalCost,
    costPer100Ml: totalMilliliters > 0 ? (totalCost / totalMilliliters) * 100 : 0,
    costPer500Ml: totalMilliliters > 0 ? (totalCost / totalMilliliters) * 500 : 0,
    costPerKg: totalGrams > 0 ? (totalCost * 1000) / totalGrams : 0,
    mmbCostSharePct: totalCost > 0 ? mmbCost / totalCost : 0,
    components,
  }
}

export function calculateTenXStockPlan({
  mmbPct,
  xl70Pct,
  targetWeightGrams,
  settings,
}: {
  mmbPct: number
  xl70Pct: number
  targetWeightGrams: number
  settings: AppSettings
}): TenXStockPlan | null {
  if (targetWeightGrams <= 0) return null
  const mmbGrams = targetWeightGrams * mmbPct
  const xl70Grams = targetWeightGrams * xl70Pct

  const xl70Micro = xl70Grams > 0 && xl70Grams < 1
  const mmbMicro = mmbGrams > 0 && mmbGrams < 1
  if (!xl70Micro && !mmbMicro) return null
  if (mmbPct * 10 + xl70Pct * 10 > 1) return null

  const reasonParts: string[] = []
  if (xl70Micro) reasonParts.push(`XL-70 (${xl70Grams.toFixed(2)}g)`)
  if (mmbMicro) reasonParts.push(`MMB (${mmbGrams.toFixed(2)}g)`)

  const { mmb, xl70, water } = settings.materials
  const minActivePct = Math.min(
    xl70Pct > 0 ? xl70Pct : Number.POSITIVE_INFINITY,
    mmbPct > 0 ? mmbPct : Number.POSITIVE_INFINITY,
  )

  const minBatchFor1g = minActivePct > 0 && Number.isFinite(minActivePct) ? Math.ceil(1 / (minActivePct * 10) / 50) * 50 : 100
  const stockBatchGrams = Math.max(100, minBatchFor1g)

  const stockMmbGrams = stockBatchGrams * (mmbPct * 10)
  const stockXl70Grams = stockBatchGrams * (xl70Pct * 10)
  const stockWaterGrams = Math.max(0, stockBatchGrams - stockMmbGrams - stockXl70Grams)

  const perBottleStockGrams = targetWeightGrams / 10
  const perBottleWaterGrams = targetWeightGrams - perBottleStockGrams

  const stockDensity =
    1 /
    ((mmbPct * 10) / mmb.density +
      (xl70Pct * 10) / xl70.density +
      (1 - (mmbPct + xl70Pct) * 10) / water.density)

  return {
    needed: true,
    reasonComponent: reasonParts.join(' / '),
    stockBatchGrams,
    stockMmbGrams,
    stockMmbMl: stockMmbGrams / mmb.density,
    stockXl70Grams,
    stockXl70Ml: stockXl70Grams / xl70.density,
    stockWaterGrams,
    stockWaterMl: stockWaterGrams / water.density,
    perBottleStockGrams,
    perBottleStockMl: perBottleStockGrams / stockDensity,
    perBottleWaterGrams,
    perBottleWaterMl: perBottleWaterGrams / water.density,
    usesCount: perBottleStockGrams > 0 ? Math.floor((stockBatchGrams / perBottleStockGrams) * 10) / 10 : 0,
  }
}

export function calculateMotherLiquorDilution({
  motherMmbPct,
  motherXl70Pct,
  dilutionN,
  targetBottleWeight,
  settings,
}: {
  motherMmbPct: number
  motherXl70Pct: number
  dilutionN: number
  targetBottleWeight: number
  settings: AppSettings
}): MotherLiquorResult {
  const safeMmb = Math.max(0, motherMmbPct)
  const safeXl70 = Math.max(0, motherXl70Pct)
  const isMotherValid = safeMmb + safeXl70 <= 1.0001
  const motherWaterPct = Math.max(0, 1 - safeMmb - safeXl70)
  const safeN = Math.max(0, dilutionN)
  const safeTarget = Math.max(0, targetBottleWeight)

  const { mmb, xl70, water } = settings.materials
  const motherGramsNeeded = safeN >= 0 ? safeTarget / (1 + safeN) : 0
  const motherWeightedDensity = safeMmb * mmb.density + safeXl70 * xl70.density + motherWaterPct * water.density
  const motherMlNeeded = motherWeightedDensity > 0 ? motherGramsNeeded / motherWeightedDensity : 0
  const waterMlNeeded = water.density > 0 ? (safeTarget - motherGramsNeeded) / water.density : 0

  const dilutedMmbPct = safeN >= 0 ? safeMmb / (1 + safeN) : 0
  const dilutedXl70Pct = safeN >= 0 ? safeXl70 / (1 + safeN) : 0

  const motherPricePerGram =
    (safeMmb * mmb.pricePerKg + safeXl70 * xl70.pricePerKg + motherWaterPct * water.pricePerKg) / 1000
  const waterPricePerGram = water.pricePerKg / 1000
  const bottleCost = motherGramsNeeded * motherPricePerGram + (safeTarget - motherGramsNeeded) * waterPricePerGram

  return {
    motherMmbPct: safeMmb,
    motherXl70Pct: safeXl70,
    motherWaterPct,
    dilutionN: safeN,
    targetBottleWeight: safeTarget,
    motherGramsNeeded,
    motherMlNeeded,
    waterMlNeeded,
    dilutedMmbPct,
    dilutedXl70Pct,
    bottleCost,
    isMotherValid,
  }
}

export function calculateReverseInventory({
  ownedMaterial,
  ownedGrams,
  mmbPct,
  xl70Pct,
  bottleWeight,
  settings,
}: {
  ownedMaterial: 'mmb' | 'xl70'
  ownedGrams: number
  mmbPct: number
  xl70Pct: number
  bottleWeight: number
  settings: AppSettings
}): ReverseInventoryResult {
  const materialPct = ownedMaterial === 'mmb' ? mmbPct : xl70Pct
  const partnerMaterial = ownedMaterial === 'mmb' ? 'xl70' : 'mmb'
  const partnerPct = ownedMaterial === 'mmb' ? xl70Pct : mmbPct
  const partnerLabel = partnerMaterial === 'xl70' ? 'XL-70' : 'MMB'

  const canMake = materialPct > 0 && ownedGrams > 0
  const maxTotalGrams = canMake ? ownedGrams / materialPct : 0
  const bottlesCount = bottleWeight > 0 ? maxTotalGrams / bottleWeight : 0

  const mixSample = calculateMix({
    mmbPct,
    xl70Pct,
    targetAmount: bottleWeight > 0 ? bottleWeight : 100,
    inputMode: 'weight',
    settings,
  })

  const partnerGrams = maxTotalGrams * partnerPct
  const partnerDensity = settings.materials[partnerMaterial].density
  const partnerMl = partnerDensity > 0 ? partnerGrams / partnerDensity : 0
  const waterMlNeeded =
    settings.materials.water.density > 0 ? (maxTotalGrams * mixSample.waterPct) / settings.materials.water.density : 0
  const totalOutputMl = mixSample.theoreticalDensity > 0 ? maxTotalGrams / mixSample.theoreticalDensity : 0
  const totalOutputCost = (maxTotalGrams * mixSample.costPerKg) / 1000

  return {
    ownedMaterial,
    ownedGrams,
    materialPct,
    maxTotalGrams,
    bottlesCount,
    partnerMaterial,
    partnerLabel,
    partnerGrams,
    partnerMl,
    waterMlNeeded,
    totalOutputMl,
    totalOutputCost,
    canMake,
  }
}

export function calculateRecipeLibraryStats(
  recipes: Recipe[],
  trialWeightGrams: number,
  settings: AppSettings,
) {
  if (recipes.length === 0) {
    return {
      count: 0,
      categoriesCount: 0,
      avgMmbPct: 0,
      avgXl70Pct: 0,
      avgWaterPct: 0,
      avgCost: 0,
    }
  }
  const categories = new Set(recipes.map((r) => r.category))
  let sumMmb = 0
  let sumXl70 = 0
  let sumWater = 0
  let sumCost = 0
  for (const r of recipes) {
    const res = calculateMix({
      mmbPct: r.mmbPct,
      xl70Pct: r.xl70Pct,
      targetAmount: trialWeightGrams,
      inputMode: 'weight',
      settings,
    })
    sumMmb += res.mmbPct
    sumXl70 += res.xl70Pct
    sumWater += res.waterPct
    sumCost += res.totalCost
  }
  return {
    count: recipes.length,
    categoriesCount: categories.size,
    avgMmbPct: sumMmb / recipes.length,
    avgXl70Pct: sumXl70 / recipes.length,
    avgWaterPct: sumWater / recipes.length,
    avgCost: sumCost / recipes.length,
  }
}
