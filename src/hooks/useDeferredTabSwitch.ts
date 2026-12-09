import { startTransition, useEffect, useState } from 'react'

/**
 * Defers heavy tab/view mounting until the Liquid Glass sliding lens finishes its glide (~260ms),
 * giving the WebGL2 spring animation 100% uncontended CPU/GPU frame budget.
 */
export function useDeferredTabSwitch<T>(target: T, delayMs = 260): { rendered: T; isPending: boolean } {
  const [rendered, setRendered] = useState<T>(target)

  useEffect(() => {
    if (Object.is(target, rendered)) return
    const timer = window.setTimeout(() => {
      startTransition(() => {
        setRendered(target)
      })
    }, delayMs)
    return () => window.clearTimeout(timer)
  }, [target, rendered, delayMs])

  return {
    rendered,
    isPending: !Object.is(target, rendered),
  }
}
