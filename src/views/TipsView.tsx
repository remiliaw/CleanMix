import { HugeiconsIcon } from '@hugeicons/react'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'
import { SAFETY_TIPS } from '@/data/tips'

export function TipsView() {
  return (
    <div className="flex flex-col gap-3">
      {/* Highlighted H318 safety strip */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-rose-950/45 p-3.5 text-xs text-rose-100">
        <span className="mt-0.5 shrink-0 text-rose-300">
          <HugeiconsIcon icon={Alert02Icon} size={18} />
        </span>
        <div>
          <p className="font-semibold">核心安全底线：防溅眼 · 贴标签 · 勿饮用</p>
          <p className="mt-1 text-[11px] leading-relaxed text-rose-100/85">
            纯品 XL-70 属严重眼损伤原料（H318），分装原液时避免溅入眼睛；所有分装喷瓶务必贴醒目中文标签，绝不用饮料瓶盛放，放置在儿童与宠物够不到的阴凉处。
          </p>
        </div>
      </div>

      <GlassAccordion variant="tiles" defaultValue={['water']} className="w-full">
        {SAFETY_TIPS.map((tip) => (
          <GlassAccordionItem key={tip.id} value={tip.id}>
            <GlassAccordionTrigger>
              <span className="text-left text-sm font-semibold">
                {tip.title} · {tip.question}
              </span>
            </GlassAccordionTrigger>
            <GlassAccordionContent>
              <div className="space-y-2.5 text-xs leading-relaxed text-slate-200">
                {tip.sections.map((section, idx) => (
                  <div key={idx} className="space-y-1.5">
                    {section.heading && (
                      <p className="font-semibold text-cyan-200">{section.heading}</p>
                    )}
                    <ul className="space-y-1.5">
                      {section.bullets.map((bullet, bIdx) => (
                        <li key={bIdx} className="flex items-start gap-2">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-cyan-400" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </GlassAccordionContent>
          </GlassAccordionItem>
        ))}
      </GlassAccordion>
    </div>
  )
}
