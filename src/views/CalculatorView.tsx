import { memo, useEffect, useMemo, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Bookmark02Icon,
  BookmarkCheck02Icon,
  DropletIcon,
  PlusSignIcon,
  RefreshIcon,
  Tag01Icon,
  TestTube01Icon,
} from '@hugeicons/core-free-icons'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { GlassSelect } from '@/components/liquid-glass/glass-select'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassCard } from '@/components/liquid-glass/glass-card'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider'
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox'
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog'
import { toast } from '@/components/liquid-glass/glass-toast'
import { SafetyAlertsBlock } from '@/components/SafetyAlertsBlock'
import { RECIPE_CATEGORIES } from '@/data/recipes'
import { useVisitedDeferredSwitch } from '@/hooks/useDeferredTabSwitch'
import {
  calculateMix,
  calculateMotherLiquorDilution,
  calculateReverseInventory,
  calculateTenXStockPlan,
} from '@/lib/calculator'
import { getContextualSafetyAlerts } from '@/lib/safety'
import type { BottleLabelData } from '@/lib/labelCanvas'
import type { AppSettings, CalcSubMode, MixInputMode, MixResult, Recipe } from '@/types/cleanmix'

interface CalculatorViewProps {
  recipes: Recipe[]
  selectedRecipeId: string
  onSelectRecipeId: (id: string) => void
  subMode: CalcSubMode
  onSubModeChange: (mode: CalcSubMode) => void
  settings: AppSettings
  favorites: string[]
  onToggleFavorite: (id: string) => void
  onSaveCustomRecipe: (input: {
    name: string
    category: string
    targetStains: string
    mmbPct: number
    xl70Pct: number
    usage: string
  }) => Recipe
  onOpenLabelDialog: (data: BottleLabelData) => void
  onBrowseRecipes: () => void
}

const PRESET_VOLUMES = [50, 100, 250, 500, 1000] as const
const INVENTORY_PRESETS = [100, 250, 500, 1000] as const
const DILUTION_PRESETS = [
  { n: 3, label: '1:3 厨房重油' },
  { n: 15, label: '1:15 万能擦桌' },
  { n: 60, label: '1:60 拖地' },
] as const

const CATEGORY_SHORT_LABELS: Record<string, string> = {
  数码电子与光学屏幕清洁: '数码屏幕',
  厨房重油与厨电清洁: '厨房重油',
  '客厅、卧室与全屋家居清洁': '客厅全屋',
  '衣物、鞋包与织物去渍': '衣物鞋包',
  '日常除胶、除墨与顽固痕迹': '除胶除墨',
  卫浴与个人生活用品清洁: '卫浴个护',
  家用私家车与骑行洗护: '汽车骑行',
  '万能储备母液与户外/运动/宠物': '母液户外',
}

const CALC_MODE_OPTIONS = [
  { value: 'preset' as const, label: '一键配比' },
  { value: 'diy' as const, label: '自由DIY' },
  { value: 'mother' as const, label: '母液稀释' },
  { value: 'reverse' as const, label: '原料反算' },
]

const UNIT_MODE_OPTIONS = [
  { value: 'weight' as const, label: '按重量(g)' },
  { value: 'volume' as const, label: '按体积(mL)' },
]

const OWNED_MAT_OPTIONS = [
  { value: 'mmb' as const, label: 'MMB' },
  { value: 'xl70' as const, label: 'XL-70' },
]

const CATEGORY_SELECT_OPTIONS = RECIPE_CATEGORIES.map((c) => ({ value: c, label: c }))

const DROPLET_ICON = <HugeiconsIcon icon={DropletIcon} />
const TAG_ICON = <HugeiconsIcon icon={Tag01Icon} />
const PLUS_ICON = <HugeiconsIcon icon={PlusSignIcon} />
const BOOKMARK_ICON = <HugeiconsIcon icon={Bookmark02Icon} />
const BOOKMARK_CHECK_ICON = <HugeiconsIcon icon={BookmarkCheck02Icon} />

const SELECT_TRUNCATE_CLASS =
  'w-full [&_button]:gap-2 [&_button>span]:min-w-0 [&_button>span]:truncate [&_button>span]:text-left'

/**
 * Category-scoped recipe selector: narrows GlassSelect down to 4-9 items per scene
 * so GlassPopup's staggered item entrance finishes in ~0.4-0.6s instead of 3.2s.
 */
const CategoryScopedRecipeSelect = memo(function CategoryScopedRecipeSelect({
  label,
  recipes,
  favorites,
  selectedRecipe,
  onSelectRecipeId,
}: {
  label: string
  recipes: Recipe[]
  favorites: string[]
  selectedRecipe: Recipe
  onSelectRecipeId: (id: string) => void
}) {
  const [scope, setScope] = useState<string>(() =>
    selectedRecipe.isCustom ? 'CUSTOM' : selectedRecipe.category,
  )

  const favoriteSet = useMemo(() => new Set(favorites), [favorites])
  const hasCustom = useMemo(() => recipes.some((r) => r.isCustom), [recipes])

  // Sync scope when selectedRecipe changes externally (e.g. from RecipesView or GlassSearch)
  useEffect(() => {
    const inScope =
      scope === 'ALL'
        ? true
        : scope === 'FAV'
          ? favoriteSet.has(selectedRecipe.id)
          : scope === 'CUSTOM'
            ? !!selectedRecipe.isCustom
            : selectedRecipe.category === scope && !selectedRecipe.isCustom
    if (!inScope) {
      setScope(selectedRecipe.isCustom ? 'CUSTOM' : selectedRecipe.category)
    }
  }, [selectedRecipe, scope, favoriteSet])

  const scopeChips = useMemo(() => {
    const chips: { key: string; label: string }[] = []
    if (favorites.length > 0) chips.push({ key: 'FAV', label: `收藏(${favorites.length})` })
    if (hasCustom) chips.push({ key: 'CUSTOM', label: '我的DIY' })
    for (const cat of RECIPE_CATEGORIES) {
      chips.push({ key: cat, label: CATEGORY_SHORT_LABELS[cat] ?? cat })
    }
    chips.push({ key: 'ALL', label: `全部(${recipes.length})` })
    return chips
  }, [favorites.length, hasCustom, recipes.length])

  const scopedRecipes = useMemo(() => {
    if (scope === 'ALL') return recipes
    if (scope === 'FAV') return recipes.filter((r) => favoriteSet.has(r.id))
    if (scope === 'CUSTOM') return recipes.filter((r) => r.isCustom)
    return recipes.filter((r) => !r.isCustom && r.category === scope)
  }, [recipes, favoriteSet, scope])

  const options = useMemo(
    () =>
      scopedRecipes.map((r) => ({
        value: r.id,
        label: `${r.isCustom ? '★ ' : `#${r.index} `}${r.name}`,
      })),
    [scopedRecipes],
  )

  const handleScopeClick = (nextScope: string) => {
    setScope(nextScope)
    const nextList =
      nextScope === 'ALL'
        ? recipes
        : nextScope === 'FAV'
          ? recipes.filter((r) => favoriteSet.has(r.id))
          : nextScope === 'CUSTOM'
            ? recipes.filter((r) => r.isCustom)
            : recipes.filter((r) => !r.isCustom && r.category === nextScope)
    if (nextList.length > 0 && !nextList.some((r) => r.id === selectedRecipe.id)) {
      onSelectRecipeId(nextList[0].id)
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="cleanmix-scroll flex gap-1.5 overflow-x-auto pb-0.5">
        {scopeChips.map((chip) => {
          const active = scope === chip.key
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => handleScopeClick(chip.key)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                active
                  ? 'bg-cyan-400/25 text-cyan-100 ring-1 ring-cyan-400/50'
                  : 'bg-white/7 text-slate-300 hover:bg-white/14'
              }`}
            >
              {chip.label}
            </button>
          )
        })}
      </div>

      <GlassSelect
        label={label}
        placeholder="选择一个配方"
        tempo="quick"
        className={SELECT_TRUNCATE_CLASS}
        value={selectedRecipe.id}
        onValueChange={(val) => {
          if (val) onSelectRecipeId(val)
        }}
        options={options}
      />
    </div>
  )
})

const MixBreakdownPanel = memo(function MixBreakdownPanel({
  mix,
  dropWeightGrams,
}: {
  mix: MixResult
  dropWeightGrams: number
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 [contain:layout_style]">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wide text-slate-200">配方组分明细</span>
        <span className="text-[11px] text-slate-400">1 滴 ≈ {dropWeightGrams.toFixed(3)}g</span>
      </div>

      <div className="flex flex-col gap-2">
        {mix.components.map((c) => {
          const isMicro = c.dropsCount !== null
          const barColor =
            c.key === 'mmb'
              ? 'bg-cyan-400'
              : c.key === 'xl70'
                ? 'bg-teal-400'
                : 'bg-sky-300/60'
          return (
            <div
              key={c.key}
              className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`size-2 shrink-0 rounded-full ${barColor}`} />
                  <span className="truncate text-xs font-medium text-white">{c.shortName}</span>
                  <span className="rounded-full bg-white/8 px-1.5 py-0.5 text-[10px] tabular-nums text-cyan-200">
                    {(c.pct * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="flex items-center gap-2 text-right">
                  <span className="text-sm font-semibold tabular-nums text-white">
                    {c.grams.toFixed(2)} g
                  </span>
                  <span className="text-xs tabular-nums text-slate-400">
                    {c.milliliters.toFixed(2)} mL
                  </span>
                </div>
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                <span
                  className={
                    isMicro
                      ? 'rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2 py-0.5 font-medium text-cyan-200'
                      : ''
                  }
                >
                  {c.dropHint}
                </span>
                <span className="tabular-nums">
                  ¥{c.cost.toFixed(2)}（占 {(c.costSharePct * 100).toFixed(1)}%）
                </span>
              </div>
            </div>
          )
        })}

        <div className="mt-0.5 flex items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-950/30 px-3 py-2 text-xs">
          <span className="font-semibold text-emerald-200">合计 (Total)</span>
          <div className="flex items-center gap-3 tabular-nums">
            <span className="font-semibold text-white">{mix.totalGrams.toFixed(2)} g</span>
            <span className="text-emerald-200/80">{mix.totalMilliliters.toFixed(2)} mL</span>
            <span className="font-semibold text-emerald-300">¥{mix.totalCost.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  )
})

const MixHeroCard = memo(function MixHeroCard({ mix }: { mix: MixResult }) {
  return (
    <GlassCard tint={0.55} blur={6} className="w-full p-4">
      <div className="grid grid-cols-3 gap-2">
        <div>
          <p className="text-[11px] text-white/65">本瓶参考成本</p>
          <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-white">
            ¥{mix.totalCost.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-white/65">成品总体积</p>
          <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-cyan-200">
            {mix.totalMilliliters.toFixed(1)}
            <span className="ml-0.5 text-xs font-medium">mL</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] text-white/65">MMB:XL-70</p>
          <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-teal-200">
            {mix.ratioLabel}
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2 border-t border-white/12 pt-2.5 text-[11px]">
        <div>
          <span className="block text-white/55">有效主体</span>
          <span className="font-semibold tabular-nums text-white">
            {(mix.activePct * 100).toFixed(1)}%
          </span>
        </div>
        <div>
          <span className="block text-white/55">理论密度</span>
          <span className="font-semibold tabular-nums text-white">
            {mix.theoreticalDensity.toFixed(3)}
          </span>
        </div>
        <div>
          <span className="block text-white/55">每100mL</span>
          <span className="font-semibold tabular-nums text-white">
            ¥{mix.costPer100Ml.toFixed(2)}
          </span>
        </div>
        <div>
          <span className="block text-white/55">每500mL</span>
          <span className="font-semibold tabular-nums text-white">
            ¥{mix.costPer500Ml.toFixed(2)}
          </span>
        </div>
      </div>
    </GlassCard>
  )
})

const TenXStockCard = memo(function TenXStockCard({
  totalGrams,
  mmbPct,
  xl70Pct,
  settings,
}: {
  totalGrams: number
  mmbPct: number
  xl70Pct: number
  settings: AppSettings
}) {
  const plan = useMemo(
    () =>
      calculateTenXStockPlan({
        mmbPct,
        xl70Pct,
        targetWeightGrams: totalGrams,
        settings,
      }),
    [mmbPct, xl70Pct, totalGrams, settings],
  )

  if (!plan) return null

  return (
    <div className="rounded-2xl border border-cyan-400/30 bg-cyan-950/40 p-3.5 [contain:layout_style]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-cyan-300">
            <HugeiconsIcon icon={TestTube01Icon} size={16} />
          </span>
          <span className="text-xs font-semibold text-cyan-100">
            10倍母液二次稀释方案（无精密秤推荐）
          </span>
        </div>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-cyan-200/80">
        当前 {plan.reasonComponent} 用量小于 1g，普通 1g 厨房秤难以称准。可先配制一瓶 {plan.stockBatchGrams}g 浓缩母液：
      </p>
      <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl bg-black/25 p-2.5 text-center text-xs tabular-nums">
        <div>
          <span className="block text-[10px] text-slate-400">母液 MMB</span>
          <span className="font-semibold text-white">{plan.stockMmbGrams.toFixed(1)} g</span>
        </div>
        <div>
          <span className="block text-[10px] text-slate-400">母液 XL-70</span>
          <span className="font-semibold text-teal-200">{plan.stockXl70Grams.toFixed(1)} g</span>
        </div>
        <div>
          <span className="block text-[10px] text-slate-400">母液蒸馏水</span>
          <span className="font-semibold text-sky-200">{plan.stockWaterGrams.toFixed(1)} g</span>
        </div>
      </div>
      <p className="mt-2 text-[11px] font-medium text-cyan-100">
        每次配 {totalGrams.toFixed(0)}g 成品时：取{' '}
        <span className="text-cyan-300">{plan.perBottleStockGrams.toFixed(1)}g 母液</span> +{' '}
        <span className="text-sky-200">{plan.perBottleWaterGrams.toFixed(1)}g 蒸馏水</span>（该母液可用{' '}
        {plan.usesCount} 次）。
      </p>
    </div>
  )
})

const MixingGuideCard = memo(function MixingGuideCard({
  mix,
  resetKey,
}: {
  mix: MixResult
  resetKey: string
}) {
  const [step1, setStep1] = useState(false)
  const [step2, setStep2] = useState(false)
  const [step3, setStep3] = useState(false)

  useEffect(() => {
    setStep1(false)
    setStep2(false)
    setStep3(false)
  }, [resetKey])

  const mmb = mix.components[0]
  const xl70 = mix.components[1]
  const water = mix.components[2]
  const hasWater = water.grams > 0.01

  const completed = [step1, step2, hasWater ? step3 : true].filter(Boolean).length
  const total = hasWater ? 3 : 2

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 [contain:layout_style]">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-100">
          防结坨分步调配引导 ({completed}/{total})
        </span>
        <button
          type="button"
          onClick={() => {
            setStep1(false)
            setStep2(false)
            setStep3(false)
          }}
          className="inline-flex items-center gap-1 rounded-full bg-white/8 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/15"
        >
          <HugeiconsIcon icon={RefreshIcon} size={12} />
          重置
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <Checkbox
          size="sm"
          color="#06b6d4"
          checked={step1}
          onChange={setStep1}
          label={`① 先向空瓶加入 MMB：${mmb.grams.toFixed(2)}g (${mmb.milliliters.toFixed(2)}mL)`}
          description={mmb.dropsCount ? `微量参考：${mmb.dropHint}` : '作为两亲助溶剂先打底，防止表活结坨'}
        />
        <Checkbox
          size="sm"
          color="#14b8a6"
          checked={step2}
          onChange={setStep2}
          label={`② 加入 XL-70：${xl70.grams.toFixed(2)}g (${xl70.milliliters.toFixed(2)}mL)`}
          description={`${xl70.dropsCount ? `${xl70.dropHint} · ` : ''}盖盖摇晃 10~20 秒，让 MMB 与 XL-70 先互溶清亮`}
        />
        {hasWater && (
          <Checkbox
            size="sm"
            color="#38bdf8"
            checked={step3}
            onChange={setStep3}
            label={`③ 最后倒入蒸馏水/纯净水：${water.milliliters.toFixed(1)}mL (${water.grams.toFixed(1)}g)`}
            description="盖紧轻摇几下静置消泡即可，切勿剧烈震荡"
          />
        )}
      </div>
    </div>
  )
})

const PresetCalculator = memo(function PresetCalculator({
  recipes,
  favorites,
  selectedRecipe,
  onSelectRecipeId,
  targetStr,
  onTargetStrChange,
  inputMode,
  onInputModeChange,
  settings,
  isFav,
  onToggleFavorite,
  onBrowseRecipes,
  onOpenLabelDialog,
}: {
  recipes: Recipe[]
  favorites: string[]
  selectedRecipe: Recipe
  onSelectRecipeId: (id: string) => void
  targetStr: string
  onTargetStrChange: (val: string) => void
  inputMode: MixInputMode
  onInputModeChange: (mode: MixInputMode) => void
  settings: AppSettings
  isFav: boolean
  onToggleFavorite: (id: string) => void
  onBrowseRecipes: () => void
  onOpenLabelDialog: (data: BottleLabelData) => void
}) {
  const targetNum = Math.max(0, Number.parseFloat(targetStr) || 0)

  const presetMix = useMemo(
    () =>
      calculateMix({
        mmbPct: selectedRecipe.mmbPct,
        xl70Pct: selectedRecipe.xl70Pct,
        targetAmount: targetNum,
        inputMode,
        settings,
      }),
    [selectedRecipe, targetNum, inputMode, settings],
  )

  const presetAlerts = useMemo(
    () =>
      getContextualSafetyAlerts({
        name: selectedRecipe.name,
        category: selectedRecipe.category,
        mmbPct: selectedRecipe.mmbPct,
        xl70Pct: selectedRecipe.xl70Pct,
        usage: selectedRecipe.usage,
        highlights: selectedRecipe.highlights,
      }),
    [selectedRecipe],
  )

  const handleOpenLabel = () => {
    onOpenLabelDialog({
      recipeName: selectedRecipe.name,
      category: selectedRecipe.category,
      mmbPct: presetMix.mmbPct,
      xl70Pct: presetMix.xl70Pct,
      waterPct: presetMix.waterPct,
      totalGrams: presetMix.totalGrams,
      totalMilliliters: presetMix.totalMilliliters,
      usageNote: selectedRecipe.usage,
      createdDate: new Date().toISOString().slice(0, 10),
      isFoodContact: /饭盒|锅|炸锅|烤箱|微波炉|食盆|猫碗|狗碗|烤盘/.test(selectedRecipe.name),
      isHighConc: presetMix.mmbPct >= 0.25 || presetMix.xl70Pct >= 0.1 || presetMix.waterPct === 0,
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 [contain:layout_style]">
        <CategoryScopedRecipeSelect
          label="选择居家清洁用途"
          recipes={recipes}
          favorites={favorites}
          selectedRecipe={selectedRecipe}
          onSelectRecipeId={onSelectRecipeId}
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-[11px] text-cyan-200">
              {selectedRecipe.category}
            </span>
            <span className="rounded-full border border-teal-400/25 bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-medium text-teal-200">
              {selectedRecipe.systemType}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <GlassButton
              size="sm"
              material="tinted"
              aria-label={isFav ? '取消收藏' : '收藏配方'}
              className="w-8 !px-0 bg-white/12 text-white"
              onClick={() => onToggleFavorite(selectedRecipe.id)}
            >
              {isFav ? BOOKMARK_CHECK_ICON : BOOKMARK_ICON}
            </GlassButton>
            <GlassButton
              size="sm"
              material="tinted"
              className="bg-white/12 text-white"
              onClick={onBrowseRecipes}
            >
              50款列表
            </GlassButton>
          </div>
        </div>

        <div className="mt-2.5 space-y-1 text-xs leading-relaxed text-slate-300">
          <p>
            <span className="font-medium text-slate-100">针对污渍：</span>
            {selectedRecipe.targetStains}
          </p>
          <p>
            <span className="font-medium text-slate-100">用法稀释：</span>
            {selectedRecipe.usage}
          </p>
          <p className="text-cyan-200/90">
            <span className="font-medium text-cyan-100">适用亮点：</span>
            {selectedRecipe.highlights}
          </p>
        </div>
      </div>

      {/* Target weight / volume input */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 [contain:layout_style]">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-100">目标配制总量</span>
          <GlassTabs<MixInputMode>
            aria-label="输入单位模式"
            size="sm"
            value={inputMode}
            onValueChange={onInputModeChange}
            options={UNIT_MODE_OPTIONS}
          />
        </div>

        <GlassInput
          size="md"
          material="tinted"
          type="number"
          min="1"
          step="1"
          className="w-full bg-slate-950/75 text-white"
          value={targetStr}
          onValueChange={onTargetStrChange}
          clearLabel="清空容量"
          start={DROPLET_ICON}
          end={<span className="text-xs text-white/60">{inputMode === 'weight' ? 'g' : 'mL'}</span>}
          placeholder="输入配制总量，如 100 或 500"
        />
        {targetNum <= 0 && <p className="mt-1.5 text-xs text-rose-300">请输入大于 0 的目标数量</p>}

        <div className="mt-2.5 flex flex-wrap gap-2">
          {PRESET_VOLUMES.map((vol) => {
            const active = Math.abs(targetNum - vol) < 0.01
            return (
              <button
                key={vol}
                type="button"
                onClick={() => onTargetStrChange(String(vol))}
                className={`rounded-full px-3 py-1 text-xs font-medium tabular-nums transition ${
                  active
                    ? 'bg-cyan-400/25 text-cyan-200 ring-1 ring-cyan-400/50'
                    : 'bg-white/8 text-slate-300 hover:bg-white/15'
                }`}
              >
                {vol}
                {inputMode === 'weight' ? 'g' : 'mL'}
              </button>
            )
          })}
        </div>
      </div>

      <MixHeroCard mix={presetMix} />

      <MixBreakdownPanel mix={presetMix} dropWeightGrams={settings.dropWeightGrams} />

      <TenXStockCard
        totalGrams={presetMix.totalGrams}
        mmbPct={selectedRecipe.mmbPct}
        xl70Pct={selectedRecipe.xl70Pct}
        settings={settings}
      />

      <MixingGuideCard mix={presetMix} resetKey={`${selectedRecipe.id}-${targetNum}-${inputMode}`} />

      <SafetyAlertsBlock alerts={presetAlerts} />

      <div className="pt-1">
        <GlassButton
          size="lg"
          material="tinted"
          className="w-full bg-cyan-500 text-slate-950"
          icon={TAG_ICON}
          iconPosition="start"
          onClick={handleOpenLabel}
        >
          生成防误饮瓶身标签
        </GlassButton>
      </div>
    </div>
  )
})

const DiyCalculator = memo(function DiyCalculator({
  settings,
  onSelectRecipeId,
  onSaveCustomRecipe,
  onOpenLabelDialog,
}: {
  settings: AppSettings
  onSelectRecipeId: (id: string) => void
  onSaveCustomRecipe: CalculatorViewProps['onSaveCustomRecipe']
  onOpenLabelDialog: (data: BottleLabelData) => void
}) {
  const [diyInputMode, setDiyInputMode] = useState<MixInputMode>('weight')
  const [diyTargetStr, setDiyTargetStr] = useState('500')
  const [diyMmbPct, setDiyMmbPct] = useState(15)
  const [diyXl70Pct, setDiyXl70Pct] = useState(10)
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customCategory, setCustomCategory] = useState<string>(RECIPE_CATEGORIES[2])
  const [customStains, setCustomStains] = useState('')
  const [customUsage, setCustomUsage] = useState('')

  const diyTargetNum = Math.max(0, Number.parseFloat(diyTargetStr) || 0)

  const diyMix = useMemo(
    () =>
      calculateMix({
        mmbPct: diyMmbPct / 100,
        xl70Pct: diyXl70Pct / 100,
        targetAmount: diyTargetNum,
        inputMode: diyInputMode,
        settings,
      }),
    [diyMmbPct, diyXl70Pct, diyTargetNum, diyInputMode, settings],
  )

  const diyAlerts = useMemo(
    () =>
      getContextualSafetyAlerts({
        name: '自由 DIY 配方',
        mmbPct: diyMmbPct / 100,
        xl70Pct: diyXl70Pct / 100,
      }),
    [diyMmbPct, diyXl70Pct],
  )

  const handleOpenLabel = () => {
    onOpenLabelDialog({
      recipeName: `DIY 清洁液 (${diyMmbPct.toFixed(1)}% MMB + ${diyXl70Pct.toFixed(1)}% XL-70)`,
      mmbPct: diyMix.mmbPct,
      xl70Pct: diyMix.xl70Pct,
      waterPct: diyMix.waterPct,
      totalGrams: diyMix.totalGrams,
      totalMilliliters: diyMix.totalMilliliters,
      usageNote: '按需喷擦或稀释使用，先在不显眼角落小试',
      createdDate: new Date().toISOString().slice(0, 10),
      isHighConc: diyMix.mmbPct >= 0.25 || diyMix.xl70Pct >= 0.1 || diyMix.waterPct === 0,
    })
  }

  const handleSaveDiySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = customName.trim()
    if (!trimmed) {
      toast.warning('请先填写配方名称')
      return
    }
    const created = onSaveCustomRecipe({
      name: trimmed,
      category: customCategory,
      targetStains: customStains.trim(),
      mmbPct: diyMmbPct / 100,
      xl70Pct: diyXl70Pct / 100,
      usage: customUsage.trim(),
    })
    onSelectRecipeId(created.id)
    setSaveDialogOpen(false)
    setCustomName('')
    setCustomStains('')
    setCustomUsage('')
    toast.success('已保存至「我的配方」', { description: created.name })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 [contain:layout_style]">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-100">DIY 配制总规模</span>
          <GlassTabs<MixInputMode>
            aria-label="DIY输入单位模式"
            size="sm"
            value={diyInputMode}
            onValueChange={setDiyInputMode}
            options={UNIT_MODE_OPTIONS}
          />
        </div>

        <GlassInput
          size="md"
          material="tinted"
          type="number"
          min="1"
          step="1"
          className="w-full bg-slate-950/75 text-white"
          value={diyTargetStr}
          onValueChange={setDiyTargetStr}
          clearLabel="清空容量"
          end={<span className="text-xs text-white/60">{diyInputMode === 'weight' ? 'g' : 'mL'}</span>}
          placeholder="如 500"
        />

        <div className="mt-2.5 flex flex-wrap gap-2">
          {PRESET_VOLUMES.map((vol) => {
            const active = Math.abs(diyTargetNum - vol) < 0.01
            return (
              <button
                key={vol}
                type="button"
                onClick={() => setDiyTargetStr(String(vol))}
                className={`rounded-full px-3 py-1 text-xs font-medium tabular-nums transition ${
                  active
                    ? 'bg-cyan-400/25 text-cyan-200 ring-1 ring-cyan-400/50'
                    : 'bg-white/8 text-slate-300 hover:bg-white/15'
                }`}
              >
                {vol}
                {diyInputMode === 'weight' ? 'g' : 'mL'}
              </button>
            )
          })}
        </div>
      </div>

      {/* Sliders & numeric fine tuning */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-slate-900/55 p-4 [contain:layout_style]">
        <div>
          <RangeSlider
            label="MMB 占比 (%)"
            value={diyMmbPct}
            onChange={setDiyMmbPct}
            min={0}
            max={100}
            step={0.5}
            color="#06b6d4"
            theme="dark"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-400">手动精确输入 MMB %</span>
            <GlassInput
              size="sm"
              material="tinted"
              type="number"
              min="0"
              max="100"
              step="0.5"
              clearable={false}
              className="w-28 bg-slate-950/75 text-white"
              value={String(diyMmbPct)}
              onValueChange={(v) => {
                const n = Number.parseFloat(v)
                if (!Number.isNaN(n)) setDiyMmbPct(Math.max(0, Math.min(100, n)))
              }}
              end={<span className="text-xs text-white/60">%</span>}
            />
          </div>
        </div>

        <div>
          <RangeSlider
            label="XL-70 占比 (%)"
            value={diyXl70Pct}
            onChange={setDiyXl70Pct}
            min={0}
            max={100}
            step={0.1}
            color="#14b8a6"
            theme="dark"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-400">手动精确输入 XL-70 %</span>
            <GlassInput
              size="sm"
              material="tinted"
              type="number"
              min="0"
              max="100"
              step="0.1"
              clearable={false}
              className="w-28 bg-slate-950/75 text-white"
              value={String(diyXl70Pct)}
              onValueChange={(v) => {
                const n = Number.parseFloat(v)
                if (!Number.isNaN(n)) setDiyXl70Pct(Math.max(0, Math.min(100, n)))
              }}
              end={<span className="text-xs text-white/60">%</span>}
            />
          </div>
        </div>

        <div
          className={`rounded-xl border px-3 py-2 text-xs ${
            diyMmbPct + diyXl70Pct > 100.01
              ? 'border-rose-400/40 bg-rose-950/50 text-rose-200'
              : 'border-emerald-400/30 bg-emerald-950/40 text-emerald-200'
          }`}
        >
          {diyMmbPct + diyXl70Pct > 100.01
            ? `⚠ 警告：MMB 与 XL-70 占比之和为 ${(diyMmbPct + diyXl70Pct).toFixed(1)}%，超过 100%，请调低输入值！`
            : `✓ 配方校验通过（蒸馏水已自动补足 ${(diyMix.waterPct * 100).toFixed(1)}% 至 100%）`}
        </div>
      </div>

      <MixHeroCard mix={diyMix} />
      <MixBreakdownPanel mix={diyMix} dropWeightGrams={settings.dropWeightGrams} />

      <TenXStockCard
        totalGrams={diyMix.totalGrams}
        mmbPct={diyMmbPct / 100}
        xl70Pct={diyXl70Pct / 100}
        settings={settings}
      />

      <SafetyAlertsBlock alerts={diyAlerts} />

      <div className="grid grid-cols-2 gap-2 pt-1">
        <GlassButton
          size="lg"
          material="tinted"
          className="bg-white/12 text-white"
          icon={PLUS_ICON}
          iconPosition="start"
          disabled={!diyMix.isValid}
          onClick={() => setSaveDialogOpen(true)}
        >
          存为我的配方
        </GlassButton>
        <GlassButton
          size="lg"
          material="tinted"
          className="bg-cyan-500 text-slate-950"
          icon={TAG_ICON}
          iconPosition="start"
          disabled={!diyMix.isValid}
          onClick={handleOpenLabel}
        >
          生成标签
        </GlassButton>
      </div>

      <GlassDialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <GlassDialogContent>
          <GlassDialogTitle>保存为我的配方</GlassDialogTitle>
          <GlassDialogDescription>
            当前比例：MMB {diyMmbPct.toFixed(1)}% · XL-70 {diyXl70Pct.toFixed(1)}% · 水{' '}
            {(diyMix.waterPct * 100).toFixed(1)}%
          </GlassDialogDescription>
          <form method="dialog" onSubmit={handleSaveDiySubmit} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-white/80">配方名称</label>
              <GlassInput
                size="md"
                material="tinted"
                required
                className="w-full bg-slate-950/75 text-white"
                value={customName}
                onValueChange={setCustomName}
                placeholder="例如：阳台玻璃门日常去印喷雾"
              />
            </div>
            <GlassSelect
              label="所属生活场景"
              tempo="quick"
              className={SELECT_TRUNCATE_CLASS}
              value={customCategory}
              onValueChange={(v) => {
                if (v) setCustomCategory(v)
              }}
              options={CATEGORY_SELECT_OPTIONS}
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-white/80">针对污渍（可选）</label>
              <GlassInput
                size="sm"
                material="tinted"
                className="w-full bg-slate-950/75 text-white"
                value={customStains}
                onValueChange={setCustomStains}
                placeholder="例如：手印、厨房飞溅油点"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-white/80">使用方法（可选）</label>
              <GlassInput
                size="sm"
                material="tinted"
                className="w-full bg-slate-950/75 text-white"
                value={customUsage}
                onValueChange={setCustomUsage}
                placeholder="例如：喷抹布擦拭后干布收干"
              />
            </div>
            <GlassDialogFooter>
              <GlassDialogClose>取消</GlassDialogClose>
              <GlassDialogClose type="submit" variant="solid">
                保存配方
              </GlassDialogClose>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  )
})

const MotherLiquorCalculator = memo(function MotherLiquorCalculator({
  settings,
}: {
  settings: AppSettings
}) {
  const [motherMmbStr, setMotherMmbStr] = useState('60')
  const [motherXl70Str, setMotherXl70Str] = useState('40')
  const [dilutionNStr, setDilutionNStr] = useState('15')
  const [motherBottleStr, setMotherBottleStr] = useState('500')

  const motherResult = useMemo(
    () =>
      calculateMotherLiquorDilution({
        motherMmbPct: (Number.parseFloat(motherMmbStr) || 0) / 100,
        motherXl70Pct: (Number.parseFloat(motherXl70Str) || 0) / 100,
        dilutionN: Math.max(0, Number.parseFloat(dilutionNStr) || 0),
        targetBottleWeight: Math.max(0, Number.parseFloat(motherBottleStr) || 0),
        settings,
      }),
    [motherMmbStr, motherXl70Str, dilutionNStr, motherBottleStr, settings],
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 [contain:layout_style]">
        <p className="text-xs font-semibold text-slate-100">
          家庭万能母液兑水稀释 (1份母液 + N份水)
        </p>
        <p className="mt-1 text-[11px] text-slate-400">
          默认按 #47 号「6:4 万能无水浓缩母液」设置，母液不长菌不占空间，用时现兑。
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] text-slate-300">母液 MMB 占比 (%)</label>
            <GlassInput
              size="sm"
              material="tinted"
              type="number"
              min="0"
              max="100"
              step="1"
              clearable={false}
              className="w-full bg-slate-950/75 text-white"
              value={motherMmbStr}
              onValueChange={setMotherMmbStr}
              end={<span className="text-xs text-white/60">%</span>}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] text-slate-300">母液 XL-70 占比 (%)</label>
            <GlassInput
              size="sm"
              material="tinted"
              type="number"
              min="0"
              max="100"
              step="1"
              clearable={false}
              className="w-full bg-slate-950/75 text-white"
              value={motherXl70Str}
              onValueChange={setMotherXl70Str}
              end={<span className="text-xs text-white/60">%</span>}
            />
          </div>
        </div>

        {!motherResult.isMotherValid && (
          <p className="mt-2 rounded-xl border border-rose-400/35 bg-rose-950/45 px-3 py-1.5 text-xs text-rose-200">
            ⚠ 母液 MMB + XL-70 占比不能超过 100%
          </p>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] text-slate-300">兑水稀释倍数 N (1:N)</label>
            <GlassInput
              size="sm"
              material="tinted"
              type="number"
              min="0"
              step="1"
              clearable={false}
              className="w-full bg-slate-950/75 text-white"
              value={dilutionNStr}
              onValueChange={setDilutionNStr}
              start={<span className="text-xs text-white/60">1 :</span>}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] text-slate-300">目标配制瓶容量 (g)</label>
            <GlassInput
              size="sm"
              material="tinted"
              type="number"
              min="1"
              step="10"
              clearable={false}
              className="w-full bg-slate-950/75 text-white"
              value={motherBottleStr}
              onValueChange={setMotherBottleStr}
              end={<span className="text-xs text-white/60">g</span>}
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {DILUTION_PRESETS.map((p) => (
            <button
              key={p.n}
              type="button"
              onClick={() => setDilutionNStr(String(p.n))}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                Math.abs((Number.parseFloat(dilutionNStr) || 0) - p.n) < 0.01
                  ? 'bg-cyan-400/25 text-cyan-200 ring-1 ring-cyan-400/50'
                  : 'bg-white/8 text-slate-300 hover:bg-white/15'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <GlassCard tint={0.55} blur={6} className="w-full p-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[11px] text-white/65">需取浓缩母液</p>
            <p className="mt-0.5 text-xl font-bold tabular-nums text-cyan-200">
              {motherResult.motherGramsNeeded.toFixed(2)} g
            </p>
            <p className="text-xs tabular-nums text-white/70">
              约 {motherResult.motherMlNeeded.toFixed(2)} mL（量杯量取）
            </p>
          </div>
          <div>
            <p className="text-[11px] text-white/65">需加蒸馏水</p>
            <p className="mt-0.5 text-xl font-bold tabular-nums text-sky-200">
              {motherResult.waterMlNeeded.toFixed(1)} mL
            </p>
            <p className="text-xs tabular-nums text-white/70">
              单瓶成本 ¥{motherResult.bottleCost.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/12 pt-2.5 text-xs">
          <div>
            <span className="text-white/60">稀释后 MMB 实际浓度：</span>
            <span className="font-semibold tabular-nums text-white">
              {(motherResult.dilutedMmbPct * 100).toFixed(2)}%
            </span>
          </div>
          <div>
            <span className="text-white/60">稀释后 XL-70 实际浓度：</span>
            <span className="font-semibold tabular-nums text-white">
              {(motherResult.dilutedXl70Pct * 100).toFixed(2)}%
            </span>
          </div>
        </div>
      </GlassCard>
    </div>
  )
})

const ReverseInventoryCalculator = memo(function ReverseInventoryCalculator({
  recipes,
  favorites,
  selectedRecipe,
  onSelectRecipeId,
  bottleWeight,
  settings,
}: {
  recipes: Recipe[]
  favorites: string[]
  selectedRecipe: Recipe
  onSelectRecipeId: (id: string) => void
  bottleWeight: number
  settings: AppSettings
}) {
  const [ownedMaterial, setOwnedMaterial] = useState<'mmb' | 'xl70'>('mmb')
  const [ownedGramsStr, setOwnedGramsStr] = useState('500')

  const reverseResult = useMemo(
    () =>
      calculateReverseInventory({
        ownedMaterial,
        ownedGrams: Math.max(0, Number.parseFloat(ownedGramsStr) || 0),
        mmbPct: selectedRecipe.mmbPct,
        xl70Pct: selectedRecipe.xl70Pct,
        bottleWeight: bottleWeight > 0 ? bottleWeight : 100,
        settings,
      }),
    [ownedMaterial, ownedGramsStr, selectedRecipe, bottleWeight, settings],
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 [contain:layout_style]">
        <p className="mb-2 text-xs font-semibold text-slate-100">
          手头原料能配几瓶反算（联动选定用途）
        </p>

        <CategoryScopedRecipeSelect
          label="目标配方"
          recipes={recipes}
          favorites={favorites}
          selectedRecipe={selectedRecipe}
          onSelectRecipeId={onSelectRecipeId}
        />

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-xs text-slate-300">手头已有原料</span>
          <GlassTabs<'mmb' | 'xl70'>
            aria-label="手头已有原料"
            size="sm"
            value={ownedMaterial}
            onValueChange={setOwnedMaterial}
            options={OWNED_MAT_OPTIONS}
          />
        </div>

        <div className="mt-3 flex flex-col gap-1.5">
          <label className="text-xs text-slate-300">
            手头原料重量 (g) · 单瓶按 {(bottleWeight > 0 ? bottleWeight : 100).toFixed(0)}g 计
          </label>
          <GlassInput
            size="md"
            material="tinted"
            type="number"
            min="1"
            step="10"
            className="w-full bg-slate-950/75 text-white"
            value={ownedGramsStr}
            onValueChange={setOwnedGramsStr}
            end={<span className="text-xs text-white/60">g</span>}
            placeholder="例如网购一瓶 500g"
          />
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2">
          {INVENTORY_PRESETS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setOwnedGramsStr(String(g))}
              className={`rounded-full px-3 py-1 text-xs font-medium tabular-nums transition ${
                Math.abs((Number.parseFloat(ownedGramsStr) || 0) - g) < 0.01
                  ? 'bg-cyan-400/25 text-cyan-200 ring-1 ring-cyan-400/50'
                  : 'bg-white/8 text-slate-300 hover:bg-white/15'
              }`}
            >
              {g}g
            </button>
          ))}
        </div>
      </div>

      <GlassCard tint={0.55} blur={6} className="w-full p-4">
        {reverseResult.canMake ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] text-white/65">最多可配成品总重</p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-white">
                  {reverseResult.maxTotalGrams.toLocaleString('en-US', {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{' '}
                  g
                </p>
                <p className="text-xs text-white/65">
                  该原料配方占比 {(reverseResult.materialPct * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-white/65">折合可配瓶数</p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-cyan-200">
                  {reverseResult.bottlesCount.toLocaleString('en-US', {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{' '}
                  瓶
                </p>
                <p className="text-xs text-white/65">
                  按单瓶 {(bottleWeight > 0 ? bottleWeight : 100).toFixed(0)}g 折算
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-white/12 pt-3 text-xs">
              <div>
                <span className="block text-white/60">需配套 {reverseResult.partnerLabel}</span>
                <span className="font-semibold tabular-nums text-teal-200">
                  {reverseResult.partnerGrams.toFixed(2)} g ({reverseResult.partnerMl.toFixed(2)} mL)
                </span>
              </div>
              <div>
                <span className="block text-white/60">需配套蒸馏水</span>
                <span className="font-semibold tabular-nums text-sky-200">
                  {reverseResult.waterMlNeeded.toLocaleString('en-US', {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{' '}
                  mL
                </span>
              </div>
              <div>
                <span className="block text-white/60">全部配完总体积</span>
                <span className="font-semibold tabular-nums text-white">
                  {reverseResult.totalOutputMl.toLocaleString('en-US', {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{' '}
                  mL
                </span>
              </div>
              <div>
                <span className="block text-white/60">全部配完总成本</span>
                <span className="font-semibold tabular-nums text-emerald-300">
                  ¥{reverseResult.totalOutputCost.toFixed(2)}
                </span>
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs text-amber-200">当前所选配方中该原料占比为 0%，无法反算。</p>
        )}
      </GlassCard>
    </div>
  )
})

export function CalculatorView({
  recipes,
  selectedRecipeId,
  onSelectRecipeId,
  subMode,
  onSubModeChange,
  settings,
  favorites,
  onToggleFavorite,
  onSaveCustomRecipe,
  onOpenLabelDialog,
  onBrowseRecipes,
}: CalculatorViewProps) {
  const {
    rendered: renderedSubMode,
    visited: visitedSubModes,
    isPending: isSubPending,
  } = useVisitedDeferredSwitch(subMode, 200)

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) ?? recipes[0],
    [recipes, selectedRecipeId],
  )

  const [inputMode, setInputMode] = useState<MixInputMode>('weight')
  const [targetStr, setTargetStr] = useState('100')

  const targetNum = Math.max(0, Number.parseFloat(targetStr) || 0)

  return (
    <div className="flex flex-col gap-3">
      {/* Sub-mode switcher */}
      <div className="flex justify-center">
        <GlassTabs<CalcSubMode>
          aria-label="计算器模块"
          size="sm"
          value={subMode}
          onValueChange={onSubModeChange}
          options={CALC_MODE_OPTIONS}
        />
      </div>

      <div className={`transition-opacity duration-150 ${isSubPending ? 'opacity-75' : 'opacity-100'}`}>
        {visitedSubModes.has('preset') && (
          <div className={renderedSubMode === 'preset' ? '' : 'hidden'}>
            <PresetCalculator
              recipes={recipes}
              favorites={favorites}
              selectedRecipe={selectedRecipe}
              onSelectRecipeId={onSelectRecipeId}
              targetStr={targetStr}
              onTargetStrChange={setTargetStr}
              inputMode={inputMode}
              onInputModeChange={setInputMode}
              settings={settings}
              isFav={favorites.includes(selectedRecipe.id)}
              onToggleFavorite={onToggleFavorite}
              onBrowseRecipes={onBrowseRecipes}
              onOpenLabelDialog={onOpenLabelDialog}
            />
          </div>
        )}

        {visitedSubModes.has('diy') && (
          <div className={renderedSubMode === 'diy' ? '' : 'hidden'}>
            <DiyCalculator
              settings={settings}
              onSelectRecipeId={onSelectRecipeId}
              onSaveCustomRecipe={onSaveCustomRecipe}
              onOpenLabelDialog={onOpenLabelDialog}
            />
          </div>
        )}

        {visitedSubModes.has('mother') && (
          <div className={renderedSubMode === 'mother' ? '' : 'hidden'}>
            <MotherLiquorCalculator settings={settings} />
          </div>
        )}

        {visitedSubModes.has('reverse') && (
          <div className={renderedSubMode === 'reverse' ? '' : 'hidden'}>
            <ReverseInventoryCalculator
              recipes={recipes}
              favorites={favorites}
              selectedRecipe={selectedRecipe}
              onSelectRecipeId={onSelectRecipeId}
              bottleWeight={targetNum}
              settings={settings}
            />
          </div>
        )}
      </div>
    </div>
  )
}
