import { useMemo, type CSSProperties } from 'react'

/**
 * Returns non-fixed, repeat-y background styles backed by pre-generated static PNG tiles.
 * Short URLs (~35 bytes) avoid 150KB getComputedStyle strings and zero startup canvas cost during WebGL2 snapshots.
 */
export function useAuroraBackdropStyles(): {
  outerStyle: CSSProperties
  gridStyle: CSSProperties
} {
  return useMemo(() => {
    const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/CleanMix/'
    return {
      outerStyle: {
        backgroundColor: '#030914',
        backgroundImage: `url("${base}aurora-tile.png")`,
        backgroundRepeat: 'repeat-y',
        backgroundPosition: 'top center',
        backgroundSize: '100% 960px',
      },
      gridStyle: {
        backgroundImage: `url("${base}aurora-grid.png")`,
        backgroundRepeat: 'repeat-y',
        backgroundPosition: 'top center',
        backgroundSize: '460px 400px',
      },
    }
  }, [])
}
