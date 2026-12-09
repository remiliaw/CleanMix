import { HugeiconsIcon } from '@hugeicons/react'
import { Alert02Icon, AlertCircleIcon, InformationCircleIcon } from '@hugeicons/core-free-icons'
import type { SafetyAlert } from '@/types/cleanmix'

export function SafetyAlertsBlock({ alerts }: { alerts: SafetyAlert[] }) {
  if (alerts.length === 0) return null

  const styles = {
    danger: {
      wrap: 'border-rose-400/35 bg-rose-950/45 text-rose-100',
      iconWrap: 'text-rose-300',
      icon: Alert02Icon,
    },
    warning: {
      wrap: 'border-amber-400/35 bg-amber-950/45 text-amber-100',
      iconWrap: 'text-amber-300',
      icon: AlertCircleIcon,
    },
    info: {
      wrap: 'border-cyan-400/25 bg-cyan-950/35 text-cyan-50',
      iconWrap: 'text-cyan-300',
      icon: InformationCircleIcon,
    },
  } as const

  return (
    <div className="flex flex-col gap-2">
      {alerts.map((alert) => {
        const s = styles[alert.severity]
        return (
          <div
            key={alert.id}
            className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed ${s.wrap}`}
          >
            <span className={`mt-0.5 shrink-0 ${s.iconWrap}`}>
              <HugeiconsIcon icon={s.icon} size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold tracking-tight">{alert.title}</p>
              <p className="mt-0.5 text-[11px] opacity-85">{alert.detail}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
