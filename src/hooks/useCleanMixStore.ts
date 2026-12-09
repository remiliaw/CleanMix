import { useCallback, useEffect, useMemo, useState } from 'react'
import { DEFAULT_DROP_WEIGHT, DEFAULT_MATERIALS } from '@/data/materials'
import { BUILTIN_RECIPES } from '@/data/recipes'
import type { AppSettings, MaterialKey, Recipe } from '@/types/cleanmix'

const KEYS = {
  settings: 'cleanmix_v1_settings',
  favorites: 'cleanmix_v1_favorites',
  customRecipes: 'cleanmix_v1_custom_recipes',
  trialWeight: 'cleanmix_v1_trial_weight',
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function useCleanMixStore() {
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = readJson<Partial<AppSettings>>(KEYS.settings, {})
    return {
      dropWeightGrams:
        typeof saved.dropWeightGrams === 'number' && saved.dropWeightGrams > 0
          ? saved.dropWeightGrams
          : DEFAULT_DROP_WEIGHT,
      materials: {
        mmb: { ...DEFAULT_MATERIALS.mmb, ...(saved.materials?.mmb ?? {}) },
        xl70: { ...DEFAULT_MATERIALS.xl70, ...(saved.materials?.xl70 ?? {}) },
        water: { ...DEFAULT_MATERIALS.water, ...(saved.materials?.water ?? {}) },
      },
    }
  })

  const [favorites, setFavorites] = useState<string[]>(() => readJson<string[]>(KEYS.favorites, ['builtin-1', 'builtin-8']))
  const [customRecipes, setCustomRecipes] = useState<Recipe[]>(() => readJson<Recipe[]>(KEYS.customRecipes, []))
  const [trialWeight, setTrialWeight] = useState<number>(() => readJson<number>(KEYS.trialWeight, 500))

  useEffect(() => {
    localStorage.setItem(KEYS.settings, JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    localStorage.setItem(KEYS.favorites, JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    localStorage.setItem(KEYS.customRecipes, JSON.stringify(customRecipes))
  }, [customRecipes])

  useEffect(() => {
    localStorage.setItem(KEYS.trialWeight, JSON.stringify(trialWeight))
  }, [trialWeight])

  const allRecipes = useMemo(() => [...BUILTIN_RECIPES, ...customRecipes], [customRecipes])

  const updateMaterial = useCallback((key: MaterialKey, patch: Partial<{ density: number; pricePerKg: number }>) => {
    setSettings((prev) => ({
      ...prev,
      materials: {
        ...prev.materials,
        [key]: {
          ...prev.materials[key],
          ...patch,
        },
      },
    }))
  }, [])

  const updateDropWeight = useCallback((dropWeightGrams: number) => {
    setSettings((prev) => ({
      ...prev,
      dropWeightGrams: dropWeightGrams > 0 ? dropWeightGrams : DEFAULT_DROP_WEIGHT,
    }))
  }, [])

  const resetMaterials = useCallback(() => {
    setSettings({
      materials: DEFAULT_MATERIALS,
      dropWeightGrams: DEFAULT_DROP_WEIGHT,
    })
  }, [])

  const toggleFavorite = useCallback((recipeId: string) => {
    setFavorites((prev) => (prev.includes(recipeId) ? prev.filter((id) => id !== recipeId) : [...prev, recipeId]))
  }, [])

  const addCustomRecipe = useCallback(
    (input: { name: string; category: string; targetStains: string; mmbPct: number; xl70Pct: number; usage: string }) => {
      const id = `custom-${Date.now()}`
      const waterPct = Math.max(0, 1 - input.mmbPct - input.xl70Pct)
      const systemType = waterPct <= 0.0001 ? '双组分无水型' : input.mmbPct >= 0.25 ? '三组分高溶型' : '三组分水基型'
      const newRecipe: Recipe = {
        id,
        index: BUILTIN_RECIPES.length + customRecipes.length + 1,
        category: input.category,
        name: input.name,
        targetStains: input.targetStains || '自定义家庭清洁场景',
        systemType,
        mmbPct: input.mmbPct,
        xl70Pct: input.xl70Pct,
        usage: input.usage || '按比例混合摇匀后按需使用',
        highlights: '由自由 DIY 配比保存至本地「我的配方」',
        isCustom: true,
        createdAt: new Date().toISOString().slice(0, 10),
      }
      setCustomRecipes((prev) => [...prev, newRecipe])
      return newRecipe
    },
    [customRecipes.length],
  )

  const deleteCustomRecipe = useCallback((recipeId: string) => {
    setCustomRecipes((prev) => prev.filter((r) => r.id !== recipeId))
    setFavorites((prev) => prev.filter((id) => id !== recipeId))
  }, [])

  return {
    settings,
    favorites,
    customRecipes,
    allRecipes,
    trialWeight,
    setTrialWeight,
    updateMaterial,
    updateDropWeight,
    resetMaterials,
    toggleFavorite,
    addCustomRecipe,
    deleteCustomRecipe,
  }
}
