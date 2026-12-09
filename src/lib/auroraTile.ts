let cachedAuroraUrl: string | null = null
let cachedGridUrl: string | null = null

function paintWrappedRadial(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  tileH: number,
  stops: [number, string][],
) {
  for (const offsetY of [-tileH, 0, tileH]) {
    const y = cy + offsetY
    if (y + r < 0 || y - r > tileH) continue
    const grad = ctx.createRadialGradient(cx, y, 0, cx, y, r)
    for (const [stop, color] of stops) grad.addColorStop(stop, color)
    ctx.fillStyle = grad
    ctx.fillRect(cx - r, y - r, r * 2, r * 2)
  }
}

/**
 * Generates a seamless vertically-tileable ocean-aurora PNG data URL once per session.
 * Replaces 6 position:fixed DOM nodes so dom-snapshot caches a single Image and skips fixed-layer penalties.
 */
export function getAuroraTileDataUrl(): string {
  if (cachedAuroraUrl) return cachedAuroraUrl
  if (typeof document === 'undefined') return ''

  const W = 480
  const H = 960
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const base = ctx.createLinearGradient(0, 0, W, H)
  base.addColorStop(0, '#020612')
  base.addColorStop(0.35, '#06182c')
  base.addColorStop(0.68, '#041d29')
  base.addColorStop(1, '#020612')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  // Cyan pool (upper-left)
  paintWrappedRadial(ctx, 72, 130, 260, H, [
    [0, 'rgba(34, 211, 238, 0.34)'],
    [0.4, 'rgba(14, 165, 233, 0.16)'],
    [0.72, 'rgba(6, 182, 212, 0.04)'],
    [1, 'rgba(3, 9, 20, 0)'],
  ])

  // Teal-emerald wave (mid-right)
  paintWrappedRadial(ctx, 410, 390, 280, H, [
    [0, 'rgba(20, 184, 166, 0.32)'],
    [0.42, 'rgba(16, 185, 129, 0.14)'],
    [0.72, 'rgba(13, 148, 136, 0.03)'],
    [1, 'rgba(3, 9, 20, 0)'],
  ])

  // Sapphire refraction core (mid-left)
  paintWrappedRadial(ctx, 130, 620, 250, H, [
    [0, 'rgba(59, 130, 246, 0.24)'],
    [0.45, 'rgba(37, 99, 235, 0.10)'],
    [1, 'rgba(3, 9, 20, 0)'],
  ])

  // Bottom cyan-teal glow (wraps smoothly across H boundary)
  paintWrappedRadial(ctx, 250, 880, 270, H, [
    [0, 'rgba(6, 182, 212, 0.34)'],
    [0.45, 'rgba(20, 184, 166, 0.16)'],
    [1, 'rgba(3, 9, 20, 0)'],
  ])

  cachedAuroraUrl = canvas.toDataURL('image/png')
  return cachedAuroraUrl
}

/**
 * Generates a single 460x400 seamless hairline grid PNG tile once per session
 * so dom-snapshot draws the grid with 1-2 drawImage calls instead of 200+ CSS gradient tiles.
 */
export function getAuroraGridDataUrl(): string {
  if (cachedGridUrl) return cachedGridUrl
  if (typeof document === 'undefined') return ''

  const W = 460
  const H = 400
  const STEP = 40
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.032)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = 0.5; x < W; x += STEP) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
  }
  for (let y = 0.5; y < H; y += STEP) {
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
  }
  ctx.stroke()

  cachedGridUrl = canvas.toDataURL('image/png')
  return cachedGridUrl
}
