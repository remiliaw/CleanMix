import { useMemo, type CSSProperties } from 'react'
import { getAuroraGridDataUrl, getAuroraTileDataUrl } from '@/lib/auroraTile'

/**
 * Returns non-fixed, repeat-y background styles backed by a one-time pre-rendered PNG data URL.
 * Zero fixed elements and zero multi-stop gradient/grid tiles during WebGL2 snapshots.
 */
export function useAuroraBackdropStyles(): {
  outerStyle: CSSProperties
  gridStyle: CSSProperties
} {
  return useMemo(() => {
    const auroraUrl = getAuroraTileDataUrl()
    const gridUrl = getAuroraGridDataUrl()
    return {
      outerStyle: {
        backgroundColor: '#030914',
        backgroundImage: auroraUrl ? `url("${auroraUrl}")` : undefined,
        backgroundRepeat: 'repeat-y',
        backgroundPosition: 'top center',
        backgroundSize: '100% 960px',
      },
      gridStyle: {
        backgroundImage: gridUrl ? `url("${gridUrl}")` : undefined,
        backgroundRepeat: 'repeat-y',
        backgroundPosition: 'top center',
        backgroundSize: '460px 400px',
      },
    }
  }, [])
}
