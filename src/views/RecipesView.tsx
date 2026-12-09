import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Bookmark02Icon,
  BookmarkCheck02Icon,
  Delete02Icon,
  LayoutGridIcon,
  SparklesIcon,
  TestTube01Icon,
} from '@hugeicons/core-free-icons'
import { GlassSearch, type GlassSearchLayer } from '@/components/liquid-glass/glass-search'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { RECIPE_CATEGORIES } from '@/data/recipes'
import { calculateMix, calculateRecipeLibraryStats } from '@/lib/calculator'
import type { AppSettings, Recipe } from '@/types/cleanmix'

interface RecipesViewProps {
  recipes: Recipe[]
  favorites: string[]
  trialWeight: number
  onTrialWeightChange: (weight: number) => void
  settings: AppSettings
  onToggleFavorite: (id: string) => void
  onDeleteCustomRecipe: (id: string) => void
  onUseRecipe: (id: string) => void
}

const TRIAL_PRESETS = [100, 250, 500, 1000] as const
const INITIAL_BATCH = 4
const LOAD_BATCH = 6

const BOOKMARK_ICON = <HugeiconsIcon icon={Bookmark02Icon} />
const BOOKMARK_CHECK_ICON = <HugeiconsIcon icon={BookmarkCheck02Icon} />
const DELETE_ICON = <HugeiconsIcon icon={Delete02Icon} />
const TUBE_ICON = <HugeiconsIcon icon={TestTube01Icon} />
const GRID_ICON = <HugeiconsIcon icon={LayoutGridIcon} />
const SPARKLES_ICON = <HugeiconsIcon icon={SparklesIcon} />

const RecipeCard = memo(function RecipeCard({
  recipe,
  effectiveTrialWeight,
  settings,
  isFav,
  onToggleFavorite,
  onDeleteCustomRecipe,
  onUseRecipe,
}: {
  recipe: Recipe
  effectiveTrialWeight: number
  settings: AppSettings
  isFav: boolean
  onToggleFavorite: (id: string) => void
  onDeleteCustomRecipe: (id: string) => void
  onUseRecipe: (id: string) => void
}) {
  const mix = useMemo(
    () =>
      calculateMix({
        mmbPct: recipe.mmbPct,
        xl70Pct: recipe.xl70Pct,
        targetAmount: effectiveTrialWeight,
        inputMode: 'weight',
        settings,
      }),
    [recipe.mmbPct, recipe.xl70Pct, effectiveTrialWeight, settings],
  )

  const mmbW = Math.round(mix.mmbPct * 100)
  const xlW = Math.round(mix.xl70Pct * 100)
  const waterW = Math.max(0, 100 - mmbW - xlW)

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 transition hover:border-cyan-400/30 [contain:layout_style]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-cyan-200">
              {recipe.isCustom ? 'DIY' : `#${recipe.index}`}
            </span>
            <span className="text-[11px] text-slate-400">{recipe.category}</span>
            {recipe.systemType.includes('无水') && (
              <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                无水浓缩
              </span>
            )}
          </div>
          <h3 className="mt-1 text-sm font-semibold leading-snug text-white">{recipe.name}</h3>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <GlassButton
            size="sm"
            material="tinted"
            aria-label={isFav ? '取消收藏' : '收藏'}
            className="w-8 !px-0 bg-white/12 text-white"
            onClick={() => onToggleFavorite(recipe.id)}
          >
            {isFav ? BOOKMARK_CHECK_ICON : BOOKMARK_ICON}
          </GlassButton>
          {recipe.isCustom && (
            <GlassButton
              size="sm"
              material="tinted"
              aria-label="删除自定义配方"
              className="w-8 !px-0 bg-white/12 text-rose-300"
              onClick={() => onDeleteCustomRecipe(recipe.id)}
            >
              {DELETE_ICON}
            </GlassButton>
          )}
        </div>
      </div>

      {/* Color-coded ratio bar */}
      <div className="mt-2.5">
        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="bg-cyan-400" style={{ width: `${mmbW}%` }} />
          <div className="bg-teal-400" style={{ width: `${xlW}%` }} />
          <div className="bg-sky-300/45" style={{ width: `${waterW}%` }} />
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] tabular-nums">
          <span className="text-cyan-200">
            MMB {(mix.mmbPct * 100).toFixed(1)}% · XL-70 {(mix.xl70Pct * 100).toFixed(1)}% · 水{' '}
            {(mix.waterPct * 100).toFixed(1)}%
          </span>
          <span className="text-slate-400">质量比 {mix.ratioLabel}</span>
        </div>
      </div>

      {/* Quick trial metrics */}
      <div className="mt-2.5 grid grid-cols-4 gap-1.5 rounded-xl bg-black/25 px-2.5 py-2 text-[11px] tabular-nums">
        <div>
          <span className="block text-[10px] text-slate-400">MMB</span>
          <span className="font-medium text-white">{mix.components[0].grams.toFixed(1)}g</span>
        </div>
        <div>
          <span className="block text-[10px] text-slate-400">XL-70</span>
          <span className="font-medium text-teal-200">{mix.components[1].grams.toFixed(2)}g</span>
        </div>
        <div>
          <span className="block text-[10px] text-slate-400">蒸馏水</span>
          <span className="font-medium text-sky-200">
            {mix.components[2].milliliters.toFixed(1)}mL
          </span>
        </div>
        <div className="text-right">
          <span className="block text-[10px] text-slate-400">{effectiveTrialWeight}g成本</span>
          <span className="font-semibold text-emerald-300">¥{mix.totalCost.toFixed(2)}</span>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-300">
        <span className="text-slate-400">痛点：</span>
        {recipe.targetStains}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">
        <span className="text-slate-400">用法：</span>
        {recipe.usage}
      </p>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="line-clamp-1 text-[11px] text-cyan-200/80">{recipe.highlights}</span>
        <GlassButton
          size="sm"
          material="tinted"
          className="bg-cyan-500 text-slate-950"
          icon={TUBE_ICON}
          iconPosition="start"
          onClick={() => onUseRecipe(recipe.id)}
        >
          去配制
        </GlassButton>
      </div>
    </div>
  )
})

export function RecipesView({
  recipes,
  favorites,
  trialWeight,
  onTrialWeightChange,
  settings,
  onToggleFavorite,
  onDeleteCustomRecipe,
  onUseRecipe,
}: RecipesViewProps) {
  const [activeCategory, setActiveCategory] = useState<string>('ALL')
  const [trialInput, setTrialInput] = useState<string>(String(trialWeight))
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_BATCH)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const effectiveTrialWeight = trialWeight > 0 ? trialWeight : 500

  const favoriteSet = useMemo(() => new Set(favorites), [favorites])

  const searchLayers: GlassSearchLayer[] = useMemo(
    () => [
      {
        value: 'builtin',
        label: '50款配方',
        icon: GRID_ICON,
        items: recipes
          .filter((r) => !r.isCustom)
          .map((r) => ({
            value: r.id,
            label: `#${r.index} ${r.name}`,
            description: `${r.category} · ${r.targetStains}`,
            keywords: [r.category, r.targetStains, r.usage, r.highlights, r.systemType],
          })),
      },
      {
        value: 'favorites',
        label: '已收藏',
        icon: BOOKMARK_CHECK_ICON,
        items: recipes
          .filter((r) => favoriteSet.has(r.id))
          .map((r) => ({
            value: r.id,
            label: r.name,
            description: `MMB ${(r.mmbPct * 100).toFixed(1)}% · XL-70 ${(r.xl70Pct * 100).toFixed(1)}%`,
            keywords: [r.category, r.targetStains],
          })),
      },
      {
        value: 'custom',
        label: '我的DIY',
        icon: SPARKLES_ICON,
        items: recipes
          .filter((r) => r.isCustom)
          .map((r) => ({
            value: r.id,
            label: r.name,
            description: `${r.category} · ${r.targetStains}`,
            keywords: [r.category, r.targetStains],
          })),
      },
    ],
    [recipes, favoriteSet],
  )

  const filteredRecipes = useMemo(() => {
    if (activeCategory === 'ALL') return recipes
    if (activeCategory === 'FAV') return recipes.filter((r) => favoriteSet.has(r.id))
    if (activeCategory === 'CUSTOM') return recipes.filter((r) => r.isCustom)
    return recipes.filter((r) => r.category === activeCategory)
  }, [recipes, favoriteSet, activeCategory])

  useEffect(() => {
    setVisibleCount(INITIAL_BATCH)
  }, [activeCategory])

  useEffect(() => {
    const el = sentinelRef.current
    if (!el || visibleCount >= filteredRecipes.length) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(filteredRecipes.length, prev + LOAD_BATCH))
        }
      },
      { rootMargin: '400px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [visibleCount, filteredRecipes.length])

  const stats = useMemo(
    () => calculateRecipeLibraryStats(filteredRecipes, effectiveTrialWeight, settings),
    [filteredRecipes, effectiveTrialWeight, settings],
  )

  const visibleRecipes = useMemo(
    () => filteredRecipes.slice(0, visibleCount),
    [filteredRecipes, visibleCount],
  )

  return (
    <div className="flex flex-col gap-3">
      {/* Multi-layer GlassSearch */}
      <div className="relative z-30">
        <GlassSearch
          label="搜索生活用途或污渍"
          placeholder="搜用途/污渍：OLED、重油、除胶、宠物…"
          className="w-full"
          layers={searchLayers}
          limit={12}
          empty="没有找到匹配的配方，可去计算器 DIY"
          onAction={(item) => onUseRecipe(item.value)}
        />
      </div>

      {/* Global single-bottle trial weight & summary strip */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 [contain:layout_style]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-slate-100">单瓶快速试算量 (g)</p>
            <p className="text-[11px] text-slate-400">修改即同步重算全表克数、毫升与成本</p>
          </div>
          <GlassInput
            size="sm"
            material="tinted"
            type="number"
            min="10"
            step="50"
            clearable={false}
            className="w-28 bg-slate-950/75 text-white"
            value={trialInput}
            onValueChange={(v) => {
              setTrialInput(v)
              const parsed = Number.parseFloat(v)
              if (!Number.isNaN(parsed) && parsed > 0) {
                onTrialWeightChange(parsed)
              }
            }}
            end={<span className="text-xs text-white/60">g</span>}
          />
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2">
          {TRIAL_PRESETS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => {
                setTrialInput(String(w))
                onTrialWeightChange(w)
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums transition ${
                Math.abs(effectiveTrialWeight - w) < 0.01
                  ? 'bg-cyan-400/25 text-cyan-200 ring-1 ring-cyan-400/50'
                  : 'bg-white/8 text-slate-300 hover:bg-white/15'
              }`}
            >
              {w}g
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2 border-t border-white/10 pt-2.5 text-center text-[11px]">
          <div>
            <span className="block text-slate-400">收录数</span>
            <span className="font-semibold tabular-nums text-white">{stats.count} 项</span>
          </div>
          <div>
            <span className="block text-slate-400">平均 MMB</span>
            <span className="font-semibold tabular-nums text-cyan-200">
              {(stats.avgMmbPct * 100).toFixed(1)}%
            </span>
          </div>
          <div>
            <span className="block text-slate-400">平均 XL-70</span>
            <span className="font-semibold tabular-nums text-teal-200">
              {(stats.avgXl70Pct * 100).toFixed(1)}%
            </span>
          </div>
          <div>
            <span className="block text-slate-400">平均单瓶</span>
            <span className="font-semibold tabular-nums text-emerald-300">
              ¥{stats.avgCost.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Category filter pills */}
      <div className="cleanmix-scroll flex gap-2 overflow-x-auto pb-1">
        {[
          { key: 'ALL', label: `全部 (${recipes.length})` },
          { key: 'FAV', label: `收藏 (${favorites.length})` },
          { key: 'CUSTOM', label: `我的DIY (${recipes.filter((r) => r.isCustom).length})` },
          ...RECIPE_CATEGORIES.map((c) => ({ key: c, label: c })),
        ].map((item) => {
          const active = activeCategory === item.key
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveCategory(item.key)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-cyan-400/25 text-cyan-100 ring-1 ring-cyan-400/50'
                  : 'border border-white/10 bg-slate-900/55 text-slate-300 hover:bg-white/10'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      {/* Recipe Cards (progressively mounted in batches of 10 for optimal mobile FPS) */}
      {filteredRecipes.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-6 text-center text-xs text-slate-400">
          该分类下暂无配方。你可以收藏常用配方或在计算器「自由DIY」中保存自己的配方。
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {visibleRecipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              effectiveTrialWeight={effectiveTrialWeight}
              settings={settings}
              isFav={favoriteSet.has(recipe.id)}
              onToggleFavorite={onToggleFavorite}
              onDeleteCustomRecipe={onDeleteCustomRecipe}
              onUseRecipe={onUseRecipe}
            />
          ))}
          {visibleCount < filteredRecipes.length && (
            <div ref={sentinelRef} className="h-6 w-full" aria-hidden />
          )}
        </div>
      )}
    </div>
  )
}
