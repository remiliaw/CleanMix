import { startTransition, useEffect, useState } from 'react'

/**
 * Defers heavy tab/view mounting until the Liquid Glass sliding lens finishes its glide (~180ms),
 * giving the WebGL2 spring animation 100% uncontended CPU/GPU frame budget.
 */
export function useDeferredTabSwitch<T>(target: T, delayMs = 180): { rendered: T; isPending: boolean } {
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

/**
 * Keep-alive variant for main tabs & sub-modes:
 * - Always waits `delayMs` so the GlassTabs sliding lens finishes its glide uncontended at 60 FPS
 *   before flipping tab visibility / mounting new views.
 * - Keeps visited tabs mounted (hidden) so switching back never rebuilds React trees or WebGL textures.
 */
export function useVisitedDeferredSwitch<T>(
  target: T,
  delayMs = 240,
): { rendered: T; visited: Set<T>; isPending: boolean } {
  const [rendered, setRendered] = useState<T>(target)
  const [visited, setVisited] = useState<Set<T>>(() => new Set([target]))

  useEffect(() => {
    if (Object.is(target, rendered)) return
    const timer = window.setTimeout(() => {
      startTransition(() => {
        setVisited((prev) => {
          if (prev.has(target)) return prev
          const next = new Set(prev)
          next.add(target)
          return next
        })
        setRendered(target)
      })
    }, delayMs)
    return () => window.clearTimeout(timer)
  }, [target, rendered, delayMs])

  return {
    rendered,
    visited,
    isPending: !Object.is(target, rendered),
  }
}
