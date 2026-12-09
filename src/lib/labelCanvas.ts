export type LabelTheme = 'thermal' | 'aurora'

export interface BottleLabelData {
  recipeName: string
  category?: string
  mmbPct: number
  xl70Pct: number
  waterPct: number
  totalGrams: number
  totalMilliliters: number
  usageNote: string
  createdDate: string
  isFoodContact?: boolean
  isHighConc?: boolean
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const chars = Array.from(text)
  const lines: string[] = []
  let current = ''
  for (const ch of chars) {
    const test = current + ch
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current)
      current = ch
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function drawBottleLabelCanvas(canvas: HTMLCanvasElement, data: BottleLabelData, theme: LabelTheme) {
  const W = 900
  const H = 560
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const isThermal = theme === 'thermal'

  if (isThermal) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)

    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 6
    roundRect(ctx, 18, 18, W - 36, H - 36, 26)
    ctx.stroke()

    ctx.fillStyle = '#0f172a'
    roundRect(ctx, 36, 36, W - 72, 68, 16)
    ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText('⚠ 居家自制清洁剂 · 禁止饮用 / 远离儿童宠物', 58, 80)
  } else {
    const bg = ctx.createLinearGradient(0, 0, W, H)
    bg.addColorStop(0, '#041326')
    bg.addColorStop(0.55, '#072238')
    bg.addColorStop(1, '#041b24')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    const glow = ctx.createRadialGradient(160, 120, 20, 160, 120, 420)
    glow.addColorStop(0, 'rgba(34, 211, 238, 0.25)')
    glow.addColorStop(1, 'rgba(34, 211, 238, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, H)

    ctx.strokeStyle = 'rgba(103, 232, 249, 0.45)'
    ctx.lineWidth = 4
    roundRect(ctx, 18, 18, W - 36, H - 36, 26)
    ctx.stroke()

    ctx.fillStyle = 'rgba(239, 68, 68, 0.22)'
    roundRect(ctx, 36, 36, W - 72, 68, 16)
    ctx.fill()
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.65)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#fecaca'
    ctx.font = 'bold 27px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText('⚠ 居家自制清洁试剂 · 禁止饮用 / 勿用饮料瓶分装', 58, 80)
  }

  // Recipe Name
  ctx.fillStyle = isThermal ? '#0f172a' : '#f8fafc'
  ctx.font = 'bold 34px "PingFang SC", "Microsoft YaHei", sans-serif'
  const titleLines = wrapText(ctx, data.recipeName, W - 96).slice(0, 2)
  let y = 152
  for (const line of titleLines) {
    ctx.fillText(line, 44, y)
    y += 44
  }

  // Formula pill row
  y = Math.max(y + 10, 226)
  ctx.fillStyle = isThermal ? '#f1f5f9' : 'rgba(255, 255, 255, 0.08)'
  roundRect(ctx, 44, y, W - 88, 90, 18)
  ctx.fill()
  if (isThermal) {
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  ctx.fillStyle = isThermal ? '#0f172a' : '#67e8f9'
  ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif'
  const ratioText = `MMB ${(data.mmbPct * 100).toFixed(1)}%  ·  XL-70 ${(data.xl70Pct * 100).toFixed(1)}%  ·  蒸馏水 ${(data.waterPct * 100).toFixed(1)}%`
  ctx.fillText(ratioText, 64, y + 38)

  ctx.fillStyle = isThermal ? '#334155' : '#cbd5e1'
  ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText(
    `本瓶规格：${data.totalGrams.toFixed(1)} g / ${data.totalMilliliters.toFixed(1)} mL    |    配制日期：${data.createdDate}`,
    64,
    y + 74,
  )

  // Usage & cautions
  y += 120
  ctx.fillStyle = isThermal ? '#0f172a' : '#e2e8f0'
  ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText('使用提示：', 44, y)

  ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillStyle = isThermal ? '#1e293b' : '#cbd5e1'
  const usageLines = wrapText(ctx, data.usageNote, W - 88).slice(0, 2)
  let uy = y + 34
  for (const line of usageLines) {
    ctx.fillText(line, 44, uy)
    uy += 32
  }

  // Bottom warning strip
  const extraWarn = [
    data.isFoodContact ? '食具/宠物碗用后须流动清水彻冲' : null,
    data.isHighConc ? '高浓配方避眼使用·塑料墙面先小试' : null,
    '避光阴凉存放·远离明火',
    'CleanMix 配方标签',
  ]
    .filter(Boolean)
    .join('  |  ')

  ctx.fillStyle = isThermal ? '#475569' : '#94a3b8'
  ctx.font = '20px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText(extraWarn, 44, H - 42)
}

export function formatLabelCopyText(data: BottleLabelData): string {
  return [
    `【${data.recipeName}】`,
    `⚠ 清洁试剂·不可饮用·远离儿童与宠物`,
    `配方比例：MMB ${(data.mmbPct * 100).toFixed(1)}% + XL-70 ${(data.xl70Pct * 100).toFixed(1)}% + 蒸馏水 ${(data.waterPct * 100).toFixed(1)}%`,
    `瓶装规格：${data.totalGrams.toFixed(1)}g (${data.totalMilliliters.toFixed(1)}mL)`,
    `配制日期：${data.createdDate}`,
    `用法提示：${data.usageNote}`,
    data.isFoodContact ? '安全须知：接触食物/宠物器皿后务必用流动清水彻底冲净。' : '安全须知：避光阴凉存放，远离明火。',
  ].join('\n')
}
