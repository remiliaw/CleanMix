import type { SafetyAlert } from '@/types/cleanmix'

export function getContextualSafetyAlerts({
  name,
  category,
  mmbPct,
  xl70Pct,
  usage,
  highlights,
}: {
  name: string
  category?: string
  mmbPct: number
  xl70Pct: number
  usage?: string
  highlights?: string
}): SafetyAlert[] {
  const alerts: SafetyAlert[] = []
  const waterPct = Math.max(0, 1 - mmbPct - xl70Pct)
  const text = `${name} ${category ?? ''} ${usage ?? ''} ${highlights ?? ''}`

  const isScreenOrOptics =
    /屏幕|OLED|显示器|镜|镜头|光学|眼镜|玻璃/.test(text) || (xl70Pct > 0 && xl70Pct <= 0.003 && waterPct >= 0.9)

  if (isScreenOrOptics) {
    alerts.push({
      id: 'distilled-water',
      severity: 'info',
      title: '必须使用蒸馏水（TDS≈0）',
      detail: '屏幕、镜头与镜面严禁使用自来水或矿泉水，防止钙镁矿物质干后留白印；XL-70 需严格控制在微量区间。',
    })
  }

  if (mmbPct >= 0.25 || xl70Pct >= 0.1 || waterPct === 0) {
    alerts.push({
      id: 'high-conc',
      severity: 'danger',
      title: '高浓度原料防护与小试提醒',
      detail:
        'XL-70 原液具严重眼损伤风险（H318），配浓液注意防溅眼；高溶配方用于亚克力(PMMA)、PC塑料或乳胶漆墙面前，务必先在角落点试确认不发白不溶漆。',
    })
  } else if (xl70Pct > 0) {
    alerts.push({
      id: 'eye-h318',
      severity: 'info',
      title: 'XL-70 原液护目防误饮提醒',
      detail: '倒取纯品 XL-70 原液时注意防溅入眼；成品务必贴“不可饮用”标签，远离儿童、宠物及明火存放。',
    })
  }

  if (/饭盒|锅|炸锅|烤箱|微波炉|食盆|猫碗|狗碗|烤盘|卡式炉/.test(text)) {
    alerts.push({
      id: 'food-rinse',
      severity: 'warning',
      title: '食品/宠物接触器皿务必彻冲',
      detail: 'MMB 与 XL-70 为非食用清洁原料，清洗饭盒、炸篮、烤盘或宠物食盆后，必须用大量流动清水彻底冲洗干净再使用。',
    })
  }

  if (/淋浴|浴缸|水垢|水龙头/.test(text)) {
    alerts.push({
      id: 'limescale',
      severity: 'info',
      title: '硬白水垢需另用柠檬酸',
      detail: '本配方专攻皮脂油膜与皂垢油脂，对碳酸钙无机白水垢无效，顽固水碱需搭配柠檬酸或白醋处理。',
    })
  }

  if (mmbPct > 0 && xl70Pct > 0 && waterPct > 0.001) {
    alerts.push({
      id: 'mix-order',
      severity: 'info',
      title: '防结块混配顺序',
      detail: '先将 MMB 与 XL-70 倒入空瓶摇匀 10~20 秒互溶，再倒入水轻摇，切勿先把 XL-70 直接倒入冷水导致结坨。',
    })
  }

  return alerts
}
