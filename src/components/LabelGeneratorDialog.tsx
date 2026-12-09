import { useEffect, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Tag01Icon } from '@hugeicons/core-free-icons'
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogIcon,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { toast } from '@/components/liquid-glass/glass-toast'
import { drawBottleLabelCanvas, formatLabelCopyText, type BottleLabelData, type LabelTheme } from '@/lib/labelCanvas'

const LABEL_THEME_OPTIONS = [
  { value: 'thermal' as const, label: '热敏黑白打印' },
  { value: 'aurora' as const, label: '深色极光卡片' },
]

interface LabelGeneratorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData: BottleLabelData
}

export function LabelGeneratorDialog({ open, onOpenChange, initialData }: LabelGeneratorDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [theme, setTheme] = useState<LabelTheme>('thermal')
  const [customTitle, setCustomTitle] = useState(initialData.recipeName)
  const [customNote, setCustomNote] = useState(initialData.usageNote)

  useEffect(() => {
    if (open) {
      setCustomTitle(initialData.recipeName)
      setCustomNote(initialData.usageNote)
    }
  }, [open, initialData.recipeName, initialData.usageNote])

  const labelData: BottleLabelData = {
    ...initialData,
    recipeName: customTitle.trim() || initialData.recipeName,
    usageNote: customNote.trim() || initialData.usageNote,
  }

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      if (canvasRef.current) {
        drawBottleLabelCanvas(canvasRef.current, labelData, theme)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [open, theme, labelData.recipeName, labelData.usageNote, labelData.totalGrams, labelData.totalMilliliters, labelData.mmbPct, labelData.xl70Pct])

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(formatLabelCopyText(labelData))
      toast.success('已复制标签文本', { description: '可直接粘贴到精臣/得力等标签机 App 打印' })
    } catch {
      toast.error('复制失败', { description: '请手动截屏或保存图片' })
    }
  }

  const handleDownloadPng = () => {
    if (!canvasRef.current) return
    const url = canvasRef.current.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = `CleanMix-${labelData.recipeName.slice(0, 14).replace(/[\\/:*?"<>|\s]+/g, '_')}.png`
    a.click()
    toast.success('已保存瓶身标签 PNG', { description: '防误饮警示与配比已导出' })
  }

  return (
    <GlassDialog open={open} onOpenChange={onOpenChange}>
      <GlassDialogContent>
        <GlassDialogIcon>
          <HugeiconsIcon icon={Tag01Icon} />
        </GlassDialogIcon>
        <GlassDialogTitle>生成防误饮瓶身标签</GlassDialogTitle>
        <GlassDialogDescription>贴于分装喷瓶上，注明成分比例与“禁止饮用”提醒。</GlassDialogDescription>

        <div className="cleanmix-scroll flex min-h-0 flex-col gap-3 overflow-x-hidden overflow-y-auto px-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-white/70">标签样式</span>
            <GlassTabs<LabelTheme>
              aria-label="标签样式"
              size="sm"
              value={theme}
              onValueChange={setTheme}
              options={LABEL_THEME_OPTIONS}
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/15 bg-black/30 p-1.5">
            <canvas ref={canvasRef} className="block h-auto w-full rounded-xl" />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-white/80">瓶身名称</label>
            <GlassInput
              size="sm"
              material="tinted"
              className="w-full bg-slate-950/75 text-white"
              value={customTitle}
              onValueChange={(v) => setCustomTitle(v)}
              clearLabel="清空名称"
              placeholder="输入喷瓶用途名称"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-white/80">使用备注</label>
            <GlassInput
              size="sm"
              material="tinted"
              className="w-full bg-slate-950/75 text-white"
              value={customNote}
              onValueChange={(v) => setCustomNote(v)}
              clearLabel="清空备注"
              placeholder="输入使用注意事项"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <GlassButton size="sm" material="tinted" className="bg-white/12 text-white" onClick={handleCopyText}>
              复制文本
            </GlassButton>
          </div>
        </div>

        <GlassDialogFooter>
          <GlassDialogClose>关闭</GlassDialogClose>
          <GlassDialogClose variant="solid" onClick={handleDownloadPng}>
            保存图片 (PNG)
          </GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  )
}
