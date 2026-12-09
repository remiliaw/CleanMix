import { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { RefreshIcon } from '@hugeicons/core-free-icons'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import {
  createConfirm,
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog'
import { toast } from '@/components/liquid-glass/glass-toast'
import type { AppSettings, MaterialKey } from '@/types/cleanmix'

interface MaterialsViewProps {
  settings: AppSettings
  onUpdateMaterial: (key: MaterialKey, patch: Partial<{ density: number; pricePerKg: number }>) => void
  onUpdateDropWeight: (dropWeight: number) => void
  onReset: () => void
}

const ORDERED_KEYS: MaterialKey[] = ['mmb', 'xl70', 'water']
const RESET_ICON = <HugeiconsIcon icon={RefreshIcon} />

export function MaterialsView({
  settings,
  onUpdateMaterial,
  onUpdateDropWeight,
  onReset,
}: MaterialsViewProps) {
  const [askReset] = useState(() => createConfirm())

  const handleReset = async () => {
    if (await askReset()) {
      onReset()
      toast.success('已恢复默认原料参数', { description: '密度、参考单价与滴重已重置' })
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 text-xs leading-relaxed text-slate-300">
        <p className="font-semibold text-white">原料参数与零售单价实时联动</p>
        <p className="mt-1 text-[11px] text-slate-400">
          修改以下密度或每公斤单价后，将自动保存至本地，并实时同步更新全站「配方大全」与「计算器」的体积换算及成本核算。
        </p>
      </div>

      {ORDERED_KEYS.map((key, idx) => {
        const mat = settings.materials[key]
        const pricePerGram = mat.pricePerKg / 1000
        return (
          <div
            key={mat.key}
            className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200">
                    原料 {idx + 1}
                  </span>
                  <span className="text-[11px] tabular-nums text-slate-400">CAS {mat.cas}</span>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-white">{mat.name}</h3>
              </div>
              <div className="shrink-0 rounded-xl border border-emerald-400/25 bg-emerald-950/35 px-2.5 py-1 text-right">
                <span className="block text-[10px] text-emerald-200/75">自动折算</span>
                <span className="text-xs font-semibold tabular-nums text-emerald-300">
                  ¥{pricePerGram.toFixed(4)} / g
                </span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-slate-300">参考密度 (g/cm³)</label>
                <GlassInput
                  size="sm"
                  material="tinted"
                  type="number"
                  step="0.001"
                  min="0.1"
                  clearable={false}
                  className="w-full bg-slate-950/75 text-white"
                  value={String(mat.density)}
                  onValueChange={(val) => {
                    const n = Number.parseFloat(val)
                    if (!Number.isNaN(n) && n > 0) onUpdateMaterial(key, { density: n })
                  }}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-slate-300">零售单价 (元/kg)</label>
                <GlassInput
                  size="sm"
                  material="tinted"
                  type="number"
                  step="0.5"
                  min="0"
                  clearable={false}
                  className="w-full bg-slate-950/75 text-white"
                  value={String(mat.pricePerKg)}
                  onValueChange={(val) => {
                    const n = Number.parseFloat(val)
                    if (!Number.isNaN(n) && n >= 0) onUpdateMaterial(key, { pricePerKg: n })
                  }}
                />
              </div>
            </div>

            <div className="mt-3 space-y-1 border-t border-white/8 pt-2.5 text-[11px] leading-relaxed text-slate-300">
              <p>
                <span className="text-slate-400">理化要点：</span>
                {mat.specs}
              </p>
              <p>
                <span className="text-slate-400">居家作用：</span>
                {mat.householdRole}
              </p>
            </div>
          </div>
        )
      })}

      {/* Dropper calibration */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-white">家用滴管单滴克重校准</p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              常规 3mL 塑料滴管 1 滴约 0.035g（用于计算器 &lt;2g 微量滴数提示）
            </p>
          </div>
          <GlassInput
            size="sm"
            material="tinted"
            type="number"
            step="0.005"
            min="0.01"
            clearable={false}
            className="w-28 shrink-0 bg-slate-950/75 text-white"
            value={String(settings.dropWeightGrams)}
            onValueChange={(val) => {
              const n = Number.parseFloat(val)
              if (!Number.isNaN(n) && n > 0) onUpdateDropWeight(n)
            }}
            end={<span className="text-xs text-white/60">g/滴</span>}
          />
        </div>
      </div>

      {/* Purchase reference note */}
      <div className="rounded-2xl border border-amber-400/25 bg-amber-950/35 p-3.5 text-[11px] leading-relaxed text-amber-100/90">
        注：默认单价按网购小瓶装（500g~1kg）估算（例如买 500g MMB 约 17-20 元、500g XL-70 约 15-18 元、超市 1.5L 屈臣氏蒸馏水约 4-5 元）；直接修改上方单价为您实际买到手的价格即可精确核算每一瓶的自制成本。
      </div>

      <div className="pt-1">
        <GlassButton
          size="md"
          material="tinted"
          className="w-full bg-white/12 text-white"
          icon={RESET_ICON}
          iconPosition="start"
          onClick={() => void handleReset()}
        >
          恢复默认参数
        </GlassButton>
      </div>

      <GlassDialog alert controller={askReset.controller}>
        <GlassDialogContent>
          <GlassDialogTitle>恢复默认原料参数？</GlassDialogTitle>
          <GlassDialogDescription>
            将把 MMB、XL-70、蒸馏水的密度、零售单价及滴管克重重置为出厂参考值。
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>取消</GlassDialogClose>
            <GlassDialogClose variant="solid" value="confirm">
              恢复默认
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  )
}
