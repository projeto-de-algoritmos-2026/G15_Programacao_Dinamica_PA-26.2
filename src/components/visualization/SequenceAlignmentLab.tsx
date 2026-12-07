import { describeAlignmentCell } from '../../algorithms/sequenceAlignment'
import { tokensEqual } from '../../core/tokenComparison'
import { useEffect, useMemo, useState } from 'react'
import type { AlignmentPoint, FunctionComparison } from '../../types'
import type {
  AlignmentExecution,
  AlignmentStep,
} from '../../types/visualization'
import { MAX_ALIGNMENT_STEPS } from '../../types/visualization'
import { useAlgorithmPlayback } from '../../hooks/useAlgorithmPlayback'
import { PlaybackControls } from './PlaybackControls'
import { DPMatrix } from '../DPMatrix'
import { AlignedDiff } from '../AlignedDiff'
import { RecurrencePanel } from './RecurrencePanel'
export function SequenceAlignmentLab({
  comparisons,
}: {
  comparisons: FunctionComparison[]
}) {
  const [name, setName] = useState(comparisons[0]?.name ?? '')
  const comparison =
    comparisons.find((fn) => fn.name === name) ?? comparisons[0]
  if (!comparison)
    return (
      <p className="empty-state">
        O laboratório requer funções correspondentes nas duas versões.
      </p>
    )
  return (
    <div>
      <label className="lab-select">
        Função correspondente{' '}
        <select
          value={comparison.name}
          onChange={(event) => setName(event.target.value)}
        >
          {comparisons.map((fn) => (
            <option key={fn.name}>{fn.name}</option>
          ))}
        </select>
      </label>
      <AlignmentExperiment key={comparison.name} comparison={comparison} />
    </div>
  )
}
function AlignmentExperiment({
  comparison,
}: {
  comparison: FunctionComparison
}) {
  const [mismatch, setMismatch] = useState(3)
  const [gap, setGap] = useState(2)
  return (
    <>
      <div className="lab-costs">
        <strong>Custos experimentais</strong>
        <span>Match = 0</span>
        <label>
          Mismatch{' '}
          <select
            aria-label="Custo de mismatch"
            value={mismatch}
            onChange={(event) => setMismatch(Number(event.target.value))}
          >
            {Array.from({ length: 21 }, (_, value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Gap{' '}
          <select
            aria-label="Custo de gap"
            value={gap}
            onChange={(event) => setGap(Number(event.target.value))}
          >
            {Array.from({ length: 21 }, (_, value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <button
          onClick={() => {
            setMismatch(3)
            setGap(2)
          }}
        >
          Restaurar custos padrão
        </button>
      </div>
      <p className="caption">
        Custos apenas do laboratório. As métricas e o resultado da análise
        principal permanecem com seus custos originais.
      </p>
      <AlignmentRun
        key={`${mismatch},${gap}`}
        comparison={comparison}
        mismatch={mismatch}
        gap={gap}
      />
    </>
  )
}
function AlignmentRun({
  comparison,
  mismatch,
  gap,
}: {
  comparison: FunctionComparison
  mismatch: number
  gap: number
}) {
  const [execution, setExecution] = useState<AlignmentExecution | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const worker = new Worker(
      new URL('../../core/lab.worker.ts', import.meta.url),
      { type: 'module' },
    )
    worker.onmessage = (
      event: MessageEvent<{ execution?: AlignmentExecution; error?: string }>,
    ) => {
      if (event.data.execution) setExecution(event.data.execution)
      else setError(event.data.error ?? 'Falha ao calcular.')
      worker.terminate()
    }
    worker.onerror = () => {
      setError('Não foi possível executar o laboratório local.')
      worker.terminate()
    }
    worker.postMessage({
      before: comparison.before.tokens,
      after: comparison.after.tokens,
      costs: { match: 0, mismatch, gap },
    })
    return () => worker.terminate()
  }, [comparison, mismatch, gap])
  if (error)
    return (
      <p role="alert" className="notice error">
        {error}
      </p>
    )
  if (!execution)
    return (
      <p role="status" className="lab-loading">
        Calculando com o algoritmo real…
      </p>
    )
  return <AlignmentPlayback execution={execution} comparison={comparison} />
}
function AlignmentPlayback({
  execution,
  comparison,
}: {
  execution: AlignmentExecution
  comparison: FunctionComparison
}) {
  const { result, steps, animated } = execution
  const total = steps.length + result.path.length
  const playback = useAlgorithmPlayback(total, animated)
  const fillCount = animated
    ? Math.min(playback.position, steps.length)
    : result.matrix.length * result.matrix[0].length
  const backCount = animated
    ? Math.max(0, playback.position - steps.length)
    : result.path.length
  const [selection, setSelection] = useState<AlignmentPoint | null>(null)
  const activeFill = steps[Math.min(fillCount, steps.length) - 1]
  const backPath = useMemo(() => [...result.path].reverse(), [result.path])
  const activeBack = backCount > 0 ? backPath[backCount - 1] : undefined
  const current =
    activeBack ??
    (activeFill ? { row: activeFill.i, column: activeFill.j } : undefined)
  const processed = useMemo(
    () =>
      animated
        ? new Set(
            steps.slice(0, fillCount).map((step) => `${step.i},${step.j}`),
          )
        : undefined,
    [animated, steps, fillCount],
  )
  const selected = selection ?? current
  const selectedStep = selected
    ? steps.find(
        (step) => step.i === selected.row && step.j === selected.column,
      )
    : undefined
  const inspection =
    selectedStep ??
    (selected ? explainCell(selected, comparison, execution) : undefined)
  const dependencies =
    inspection?.kind === 'cell'
      ? [
          { row: inspection.i - 1, column: inspection.j - 1 },
          { row: inspection.i - 1, column: inspection.j },
          { row: inspection.i, column: inspection.j - 1 },
        ]
      : []
  const visibleOperations =
    backCount > 0
      ? result.operations.slice(
          Math.max(0, result.operations.length - backCount + 1),
        )
      : []
  const counts = { match: 0, insertion: 0, deletion: 0, substitution: 0 }
  result.operations.forEach((operation) => counts[operation.type]++)
  return (
    <div className="alignment-playback">
      <div className="lab-metrics">
        <span>
          Tokens{' '}
          <strong>
            {comparison.before.tokens.length} / {comparison.after.tokens.length}
          </strong>
        </span>
        <span>
          Matriz{' '}
          <strong>
            {result.matrix.length} × {result.matrix[0].length}
          </strong>
        </span>
        <span>
          Células calculadas{' '}
          <strong>{result.matrix.length * result.matrix[0].length}</strong>
        </span>
        <span>
          Custo ótimo{' '}
          <strong data-testid="optimal-cost">{result.totalCost}</strong>
        </span>
        <span>
          Algoritmo + registro{' '}
          <strong>
            {execution.duration === 0
              ? '0 ms (resolução do relógio)'
              : `${execution.duration.toFixed(3)} ms`}
          </strong>
        </span>
        {Object.entries(counts).map(([type, count]) => (
          <span key={type}>
            {type}
            <strong>{count}</strong>
          </span>
        ))}
      </div>
      <p className="caption">
        Tempo medido na execução real, incluindo instrumentação; independe da
        velocidade da animação.
      </p>
      <details>
        <summary>Código e sequências da função {comparison.name}()</summary>
        <div className="token-diff">
          {[comparison.before, comparison.after].map((fn, index) => (
            <div key={index}>
              <h4>{index === 0 ? 'Original' : 'Modificada'}</h4>
              <pre className="source-preview">
                <code>{fn.source}</code>
              </pre>
              <p className="sequence-text">
                [{fn.tokens.map((token) => token.value).join(' · ')}]
              </p>
            </div>
          ))}
        </div>
      </details>
      {!animated && (
        <p role="status" className="notice warning">
          Passo a passo indisponível: matriz acima de {MAX_ALIGNMENT_STEPS}{' '}
          células. Resultado completo acessível por blocos, sem truncamento.
        </p>
      )}
      <PlaybackControls playback={playback} enabled={animated} />
      {animated && (
        <button onClick={() => playback.seek(steps.length + 1)}>
          Iniciar backtracking
        </button>
      )}
      <p className="lab-phase" role="status">
        {backCount > 0
          ? `Backtracking: ${backCount} / ${result.path.length} células. Parte da célula final e segue o caminho retornado pelo núcleo.`
          : `Preenchimento: ${fillCount} / ${result.matrix.length * result.matrix[0].length} células processadas (${Math.round((100 * fillCount) / (result.matrix.length * result.matrix[0].length))}%).`}
      </p>
      <div className="lab-split">
        <DPMatrix
          matrix={result.matrix}
          rowLabels={comparison.before.tokens.map((token) => token.value)}
          columnLabels={comparison.after.tokens.map((token) => token.value)}
          path={backPath.slice(0, backCount)}
          current={current}
          processed={processed}
          dependencies={dependencies}
          onSelect={(point) => {
            playback.pause()
            setSelection(point)
          }}
        />
        <aside className="decision-panel">
          <button disabled={!selection} onClick={() => setSelection(null)}>
            Seguir decisão atual
          </button>
          {inspection &&
          (!processed || processed.has(`${inspection.i},${inspection.j}`)) ? (
            <AlignmentDecision
              step={inspection}
              comparison={comparison}
              gap={result.costs.gap}
            />
          ) : (
            <p>Selecione uma célula processada ou avance um passo.</p>
          )}
          {activeBack && backCount > 1 && (
            <p>
              Movimento:{' '}
              <strong>
                {
                  result.operations[result.operations.length - backCount + 1]
                    ?.type
                }
              </strong>{' '}
              · D[{backPath[backCount - 2].row}][
              {backPath[backCount - 2].column}] → D[{activeBack.row}][
              {activeBack.column}]
            </p>
          )}
        </aside>
      </div>
      {backCount > 0 && (
        <>
          <h3>
            Alinhamento reconstruído · {visibleOperations.length} operações
          </h3>
          <AlignedDiff
            comparison={{
              ...comparison,
              alignment: { ...result, operations: visibleOperations },
            }}
          />
        </>
      )}
      <RecurrencePanel algorithm="alignment" />
    </div>
  )
}
function explainCell(
  point: AlignmentPoint,
  comparison: FunctionComparison,
  execution: AlignmentExecution,
): AlignmentStep {
  const { row: i, column: j } = point
  return describeAlignmentCell(
    i,
    j,
    execution.result.matrix,
    execution.result.costs,
    i > 0 &&
      j > 0 &&
      tokensEqual(
        comparison.before.tokens[i - 1],
        comparison.after.tokens[j - 1],
      ),
  )
}
function AlignmentDecision({
  step,
  comparison,
  gap,
}: {
  step: AlignmentStep
  comparison: FunctionComparison
  gap: number
}) {
  const { i, j } = step
  return (
    <>
      <h3>
        Decisão D[{i}][{j}] = {step.value}
      </h3>
      {step.kind === 'origin' ? (
        <p>Inicialização D[0][0] = 0: dois prefixos vazios.</p>
      ) : step.kind !== 'cell' ? (
        <p>
          Condição de contorno: D[{i}][{j}] = {i || j} × gap ({gap}) ={' '}
          {step.value}. {j === 0 ? 'Remoções' : 'Inserções'} até o prefixo
          vazio.
        </p>
      ) : (
        <>
          <p>
            Comparando <code>{comparison.before.tokens[i - 1].value}</code> com{' '}
            <code>{comparison.after.tokens[j - 1].value}</code>.
          </p>
          <dl className="algorithm-facts">
            <div>
              <dt>
                Diagonal D[{i - 1}][{j - 1}] + {step.diagonalCost}
              </dt>
              <dd>{step.diagonal}</dd>
            </div>
            <div>
              <dt>
                Remoção D[{i - 1}][{j}] + {gap}
              </dt>
              <dd>{step.deletion}</dd>
            </div>
            <div>
              <dt>
                Inserção D[{i}][{j - 1}] + {gap}
              </dt>
              <dd>{step.insertion}</dd>
            </div>
          </dl>
          <p>
            Operação selecionada: <strong>{step.selected}</strong>.
          </p>
          {(step.ties ?? 0) > 1 && (
            <p className="notice warning">
              Empate entre {step.ties} candidatos: múltiplas escolhas ótimas.
              Prioridade: diagonal, remoção, inserção.
            </p>
          )}
        </>
      )}
    </>
  )
}
