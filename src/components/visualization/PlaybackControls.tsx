import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  ChevronsRight,
} from 'lucide-react'
import type { useAlgorithmPlayback } from '../../hooks/useAlgorithmPlayback'
export function PlaybackControls({
  playback,
  enabled = true,
}: {
  playback: ReturnType<typeof useAlgorithmPlayback>
  enabled?: boolean
}) {
  const { position, total, running, navigate } = playback
  return (
    <div className="playback">
      <div className="playback-buttons">
        <button
          disabled={!enabled || total === 0}
          onClick={running ? playback.pause : playback.play}
        >
          {running ? <Pause size={15} /> : <Play size={15} />}{' '}
          {running
            ? 'Pausar'
            : position === 0 || position === total
              ? 'Iniciar'
              : 'Continuar'}
        </button>
        <button
          disabled={!enabled || position === 0}
          onClick={() => navigate('back')}
        >
          <SkipBack size={15} />
          Retroceder
        </button>
        <button
          disabled={!enabled || position === total}
          onClick={() => navigate('next')}
        >
          <SkipForward size={15} />
          Avançar um passo
        </button>
        <button disabled={!enabled} onClick={() => navigate('reset')}>
          <RotateCcw size={15} />
          Reiniciar
        </button>
        <button onClick={() => navigate('final')}>
          <ChevronsRight size={15} />
          Resultado final
        </button>
        <label>
          Velocidade{' '}
          <select
            aria-label="Velocidade de execução"
            value={playback.delay}
            onChange={(event) => playback.setDelay(Number(event.target.value))}
          >
            <option value={1000}>Lenta · 1 s</option>
            <option value={300}>Normal · 300 ms</option>
            <option value={50}>Rápida · 50 ms</option>
          </select>
        </label>
      </div>
      <div className="playback-progress">
        <progress max={Math.max(1, total)} value={position} />
        <output>
          {position} / {total} passos ·{' '}
          {total === 0 ? 100 : Math.round((100 * position) / total)}%
        </output>
      </div>
    </div>
  )
}
