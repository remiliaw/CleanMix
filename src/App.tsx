import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  BookOpen02Icon,
  Calculator01Icon,
  DropletIcon,
  Settings02Icon,
  Shield01Icon,
  Tag01Icon,
} from '@hugeicons/core-free-icons'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassBadge } from '@/components/liquid-glass/glass-badge'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { useAuroraBackdropStyles } from '@/components/AuroraBackdrop'
import { LabelGeneratorDialog } from '@/components/LabelGeneratorDialog'
import { useCleanMixStore } from '@/hooks/useCleanMixStore'
import { useVisitedDeferredSwitch } from '@/hooks/useDeferredTabSwitch'
import { CalculatorView } from '@/views/CalculatorView'
import { RecipesView } from '@/views/RecipesView'
import { MaterialsView } from '@/views/MaterialsView'
import { TipsView } from '@/views/TipsView'
import { calculateMix } from '@/lib/calculator'
import type { BottleLabelData } from '@/lib/labelCanvas'
import type { CalcSubMode, MainTab } from '@/types/cleanmix'

const NARROW_QUERY = '(max-width: 359px)'
const watchNarrow = (cb: () => void) => {
  const mql = matchMedia(NARROW_QUERY)
  mql.addEventListener('change', cb)
  return () => mql.removeEventListener('change', cb)
}

const MAIN_TAB_OPTIONS = [
  { value: 'calc' as const, label: '计算', icon: <HugeiconsIcon icon={Calculator01Icon} /> },
  { value: 'recipes' as const, label: '配方', icon: <HugeiconsIcon icon={BookOpen02Icon} /> },
  { value: 'materials' as const, label: '原料', icon: <HugeiconsIcon icon={Settings02Icon} /> },
  { value: 'tips' as const, label: '贴士', icon: <HugeiconsIcon icon={Shield01Icon} /> },
]

const HEADER_TAG_ICON = <HugeiconsIcon icon={Tag01Icon} />

export default function App() {
  const store = useCleanMixStore()
  const { outerStyle, gridStyle } = useAuroraBackdropStyles()
  const [activeTab, setActiveTab] = useState<MainTab>('calc')
  const {
    rendered: renderedTab,
    visited: visitedTabs,
    isPending: isTabPending,
  } = useVisitedDeferredSwitch(activeTab, 240)
  const [calcSubMode, setCalcSubMode] = useState<CalcSubMode>('preset')
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>('builtin-1')
  const [labelDialogOpen, setLabelDialogOpen] = useState(false)
  const [labelData, setLabelData] = useState<BottleLabelData | null>(null)

  const isNarrow = useSyncExternalStore(
    watchNarrow,
    () => matchMedia(NARROW_QUERY).matches,
    () => false,
  )

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [renderedTab])

  const selectedRecipe = useMemo(
    () => store.allRecipes.find((r) => r.id === selectedRecipeId) ?? store.allRecipes[0],
    [store.allRecipes, selectedRecipeId],
  )

  const openQuickLabel = useCallback(() => {
    const mix = calculateMix({
      mmbPct: selectedRecipe.mmbPct,
      xl70Pct: selectedRecipe.xl70Pct,
      targetAmount: store.trialWeight || 500,
      inputMode: 'weight',
      settings: store.settings,
    })
    setLabelData({
      recipeName: selectedRecipe.name,
      category: selectedRecipe.category,
      mmbPct: mix.mmbPct,
      xl70Pct: mix.xl70Pct,
      waterPct: mix.waterPct,
      totalGrams: mix.totalGrams,
      totalMilliliters: mix.totalMilliliters,
      usageNote: selectedRecipe.usage,
      createdDate: new Date().toISOString().slice(0, 10),
      isFoodContact: /饭盒|锅|炸锅|烤箱|微波炉|食盆|猫碗|狗碗|烤盘/.test(selectedRecipe.name),
      isHighConc: mix.mmbPct >= 0.25 || mix.xl70Pct >= 0.1 || mix.waterPct === 0,
    })
    setLabelDialogOpen(true)
  }, [selectedRecipe, store.trialWeight, store.settings])

  const handleUseRecipeFromLibrary = useCallback(
    (id: string) => {
      setSelectedRecipeId(id)
      setCalcSubMode('preset')
      setActiveTab('calc')
      const found = store.allRecipes.find((r) => r.id === id)
      if (found) {
        toast.info('已带入配比计算器', { description: found.name })
      }
    },
    [store.allRecipes],
  )

  const handleOpenLabelDialog = useCallback((data: BottleLabelData) => {
    setLabelData(data)
    setLabelDialogOpen(true)
  }, [])

  const handleBrowseRecipes = useCallback(() => {
    setActiveTab('recipes')
  }, [])

  const handleDeleteCustomRecipe = useCallback(
    (id: string) => {
      store.deleteCustomRecipe(id)
      if (selectedRecipeId === id) setSelectedRecipeId('builtin-1')
      toast.info('已删除自定义配方')
    },
    [store, selectedRecipeId],
  )

  const fallbackLabelData: BottleLabelData = useMemo(() => {
    const mix = calculateMix({
      mmbPct: selectedRecipe.mmbPct,
      xl70Pct: selectedRecipe.xl70Pct,
      targetAmount: 100,
      inputMode: 'weight',
      settings: store.settings,
    })
    return {
      recipeName: selectedRecipe.name,
      category: selectedRecipe.category,
      mmbPct: mix.mmbPct,
      xl70Pct: mix.xl70Pct,
      waterPct: mix.waterPct,
      totalGrams: mix.totalGrams,
      totalMilliliters: mix.totalMilliliters,
      usageNote: selectedRecipe.usage,
      createdDate: new Date().toISOString().slice(0, 10),
    }
  }, [selectedRecipe, store.settings])

  return (
    <div className="relative min-h-dvh w-full overflow-x-clip" style={outerStyle}>
      <GlassToaster side="top" align="center" />

      {/* Centered mobile-first portrait frame (native document scroll for 0-cost Liquid Glass scroll rides) */}
      <div
        className="relative mx-auto flex min-h-dvh w-full max-w-[460px] flex-col sm:border-x sm:border-white/10 sm:bg-slate-950/20"
        style={gridStyle}
      >
        {/* Top bar */}
        <header className="flex shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-200">
              <HugeiconsIcon icon={DropletIcon} size={18} />
            </div>
            <div className="min-w-0">
              {/* Isolated offsetParent so GlassBadge snapshots only 2 nodes instead of the entire page */}
              <div className="relative flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-white">CleanMix</h1>
                <GlassBadge>50+</GlassBadge>
              </div>
              <p className="truncate text-[11px] text-slate-400">MMB + XL-70 居家试剂配比助手</p>
            </div>
          </div>

          <GlassButton
            size="md"
            aria-label="生成瓶身标签"
            className="w-10 !px-0"
            onClick={openQuickLabel}
          >
            {HEADER_TAG_ICON}
          </GlassButton>
        </header>

        {/* Main document-flow content */}
        <main
          className={`flex-1 px-4 pt-1 pb-28 transition-opacity duration-150 ${
            isTabPending ? 'opacity-75' : 'opacity-100'
          }`}
        >
          {visitedTabs.has('calc') && (
            <div className={renderedTab === 'calc' ? '' : 'hidden'}>
              <CalculatorView
                recipes={store.allRecipes}
                selectedRecipeId={selectedRecipeId}
                onSelectRecipeId={setSelectedRecipeId}
                subMode={calcSubMode}
                onSubModeChange={setCalcSubMode}
                settings={store.settings}
                favorites={store.favorites}
                onToggleFavorite={store.toggleFavorite}
                onSaveCustomRecipe={store.addCustomRecipe}
                onOpenLabelDialog={handleOpenLabelDialog}
                onBrowseRecipes={handleBrowseRecipes}
              />
            </div>
          )}

          {visitedTabs.has('recipes') && (
            <div className={renderedTab === 'recipes' ? '' : 'hidden'}>
              <RecipesView
                recipes={store.allRecipes}
                favorites={store.favorites}
                trialWeight={store.trialWeight}
                onTrialWeightChange={store.setTrialWeight}
                settings={store.settings}
                onToggleFavorite={store.toggleFavorite}
                onDeleteCustomRecipe={handleDeleteCustomRecipe}
                onUseRecipe={handleUseRecipeFromLibrary}
              />
            </div>
          )}

          {visitedTabs.has('materials') && (
            <div className={renderedTab === 'materials' ? '' : 'hidden'}>
              <MaterialsView
                settings={store.settings}
                onUpdateMaterial={store.updateMaterial}
                onUpdateDropWeight={store.updateDropWeight}
                onReset={store.resetMaterials}
              />
            </div>
          )}

          {visitedTabs.has('tips') && (
            <div className={renderedTab === 'tips' ? '' : 'hidden'}>
              <TipsView />
            </div>
          )}
        </main>

        {/* Floating bottom Liquid Glass navigation dock (data-glass-skip prevents found.pinned penalties) */}
        <nav
          aria-label="主导航"
          data-glass-skip=""
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center bg-gradient-to-t from-[#030914] via-[#030914]/75 to-transparent px-3 pt-5 pb-3"
        >
          <div className="pointer-events-auto">
            <GlassTabs<MainTab>
              aria-label="主视图切换"
              size={isNarrow ? 'sm' : 'md'}
              value={activeTab}
              onValueChange={setActiveTab}
              highlightClassName="bg-cyan-400/30 dark:bg-cyan-400/35"
              className="border border-white/15 bg-slate-950/80 shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
              options={MAIN_TAB_OPTIONS}
            />
          </div>
        </nav>
      </div>

      <LabelGeneratorDialog
        open={labelDialogOpen}
        onOpenChange={setLabelDialogOpen}
        initialData={labelData ?? fallbackLabelData}
      />
    </div>
  )
}
