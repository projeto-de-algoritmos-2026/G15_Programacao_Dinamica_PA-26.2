import { useEffect, useState } from 'react'
import { playbackPosition } from '../utils/visualization'
/** Os componentes são remontados a cada revisão dos dados ou parâmetros; a desmontagem cancela os temporizadores. */
export function useAlgorithmPlayback(total: number, enabled = true) {
  const [position, setPosition] = useState(enabled ? 0 : total)
  const [playing, setPlaying] = useState(false)
  const [delay, setDelay] = useState(300)
  useEffect(() => {
    if (!playing || !enabled || position >= total) return
    const timer = setTimeout(
      () => setPosition((current) => Math.min(total, current + 1)),
      delay,
    )
    return () => clearTimeout(timer)
  }, [playing, enabled, position, total, delay])
  const running = playing && position < total
  return {
    position,
    total,
    delay,
    running,
    setDelay,
    seek: (next: number) => {
      setPlaying(false)
      setPosition(Math.max(0, Math.min(total, next)))
    },
    play: () => {
      if (position >= total) setPosition(0)
      setPlaying(true)
    },
    pause: () => setPlaying(false),
    navigate: (action: 'next' | 'back' | 'reset' | 'final') => {
      setPlaying(false)
      setPosition((current) => playbackPosition(current, action, total))
    },
  }
}
