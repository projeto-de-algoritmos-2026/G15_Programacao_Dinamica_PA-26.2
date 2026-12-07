import { useMemo, useState, useId } from 'react'
import type { AnalysisResult, FunctionOrderAnalysis } from '../../types'
import { recordLIS } from '../../algorithms/execution'
import { MAX_LIS_ELEMENTS, LIST_PAGE_SIZE } from '../../types/visualization'
import {
  sequenceForOrder,
  moveFunction,
  replayLIS,
} from '../../utils/visualization'
import { useAlgorithmPlayback } from '../../hooks/useAlgorithmPlayback'
import { PlaybackControls } from './PlaybackControls'
import { MovementGraph } from '../MovementGraph'
import { RecurrencePanel } from './RecurrencePanel'
export function LISLab({ result }: { result: AnalysisResult }) {
  const [after, setAfter] = useState(result.order.afterOrder)
  const [orientation, setOrientation] = useState<'engine' | 'new-order'>(
    'engine',
  )
  const [editPage, setEditPage] = useState(0)
  const experimental = after.some(
    (name, index) => name !== result.order.afterOrder[index],
  )
  const sequence = useMemo(
    () => sequenceForOrder(result.order.beforeOrder, after, orientation),
    [result.order.beforeOrder, after, orientation],
  )
  if (result.matched.length === 0)
    return (
      <div className="empty-state">
        <h3>Não há funções correspondentes para a LIS</h3>
        <p>
          São necessários nomes únicos presentes nas duas versões. Adicionadas:{' '}
          {result.added.length}; removidas: {result.removed.length}.
        </p>
        <RecurrencePanel algorithm="lis" />
      </div>
    )
  function shuffle() {
    const names = [...after]
    for (let index = names.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1))
      ;[names[index], names[other]] = [names[other], names[index]]
    }
    setAfter(names)
  }
  return (
    <div>
      <p className="caption">
        Índices e posições usam base 0. Predecessor −1 indica ausência. A
        reprodução padrão usa exatamente a sequência do motor.
      </p>
      <div className="order-summary">
        <p>
          <strong>Original:</strong>{' '}
          {result.order.beforeOrder.join(' · ') || '∅'}
        </p>
        <p>
          <strong>Nova ordem{experimental ? ' experimental' : ''}:</strong>{' '}
          {after.join(' · ') || '∅'}
        </p>
        <p>
          <strong>Nova ordem → posições originais:</strong> [
          {sequenceForOrder(
            result.order.beforeOrder,
            after,
            'new-order',
          ).values.join(', ')}
          ]
        </p>
      </div>
      <label className="lab-select">
        Orientação da sequência{' '}
        <select
          aria-label="Orientação da sequência"
          value={orientation}
          onChange={(event) =>
            setOrientation(event.target.value as 'engine' | 'new-order')
          }
        >
          <option value="engine">Motor: ordem original → posições novas</option>
          <option value="new-order">Nova ordem → posições originais</option>
        </select>
      </label>
      <p className="caption">
        As duas permutações têm o mesmo comprimento ótimo. Em empates, o
        conjunto de nomes escolhido pode diferir conforme a orientação; a
        análise principal não é alterada.
      </p>
      <details className="order-editor">
        <summary>Experimentar reorganização (cópia local)</summary>
        <p>
          Os botões alteram somente a ordem do laboratório, sem editar código ou
          resultados principais.
        </p>
        <div className="playback-buttons">
          <button onClick={() => setAfter([...result.order.beforeOrder])}>
            Restaurar ordem original
          </button>
          <button onClick={() => setAfter([...result.order.afterOrder])}>
            Restaurar ordem analisada
          </button>
          <button onClick={() => setAfter([...after].reverse())}>
            Inverter ordem
          </button>
          <button onClick={shuffle}>Embaralhar funções</button>
        </div>
        <label>
          Página{' '}
          <select
            aria-label="Página da ordem experimental"
            value={editPage}
            onChange={(event) => setEditPage(Number(event.target.value))}
          >
            {Array.from(
              { length: Math.max(1, Math.ceil(after.length / 20)) },
              (_, index) => (
                <option key={index} value={index}>
                  {index + 1}
                </option>
              ),
            )}
          </select>
        </label>
        <ol className="order-editor-list">
          {after
            .slice(editPage * 20, (editPage + 1) * 20)
            .map((name, local) => {
              const index = editPage * 20 + local
              return (
                <li key={name}>
                  <code>
                    {index}. {name}
                  </code>
                  <button
                    disabled={index === 0}
                    aria-label={`Subir ${name}`}
                    onClick={() => setAfter(moveFunction(after, index, -1))}
                  >
                    Subir
                  </button>
                  <button
                    disabled={index === after.length - 1}
                    aria-label={`Descer ${name}`}
                    onClick={() => setAfter(moveFunction(after, index, 1))}
                  >
                    Descer
                  </button>
                </li>
              )
            })}
        </ol>
      </details>
      {experimental && (
        <p className="notice warning">
          Ordem experimental ativa. A análise convencional conserva seu
          resultado original.
        </p>
      )}
      <LISPlayback
        key={`${orientation}:${JSON.stringify(after)}`}
        result={result}
        after={after}
        names={sequence.names}
        values={sequence.values}
      />
    </div>
  )
}
function LISPlayback({
  result,
  after,
  names,
  values,
}: {
  result: AnalysisResult
  after: string[]
  names: string[]
  values: number[]
}) {
  const execution = useMemo(() => recordLIS(values), [values])
  const { steps, animated } = execution
  const playback = useAlgorithmPlayback(steps.length, animated)
  const state = useMemo(
    () =>
      animated
        ? replayLIS(values.length, steps, playback.position)
        : {
            dp: execution.result.dp,
            predecessors: execution.result.predecessors,
            reconstructed: execution.result.indices,
            bestEnd: execution.result.indices.at(-1) ?? -1,
          },
    [animated, execution, values.length, steps, playback.position],
  )
  const current = steps[playback.position - 1]
  const [page, setPage] = useState(0)
  const [follow, setFollow] = useState(true)
  const activeIndex =
    current?.type === 'compare' || current?.type === 'endpoint'
      ? current.i
      : current?.type === 'reconstruct'
        ? current.index
        : -1
  const activePage = follow
    ? Math.max(0, Math.floor(activeIndex / LIST_PAGE_SIZE))
    : page
  const start = activePage * LIST_PAGE_SIZE
  const indices = Array.from(
    { length: Math.min(LIST_PAGE_SIZE, values.length - start) },
    (_, index) => start + index,
  )
  const reconstructed = new Set(state.reconstructed)
  const id = useId().replace(/:/g, '')
  const finished = !animated || playback.position === steps.length
  const stationary = execution.result.indices.map((index) => names[index])
  const stationarySet = new Set(stationary)
  const ranks = new Map(after.map((name, index) => [name, index]))
  const order: FunctionOrderAnalysis = {
    beforeOrder: result.order.beforeOrder,
    afterOrder: after,
    positions: result.order.beforeOrder.map((name) => ranks.get(name) ?? 0),
    lis: execution.result,
    stationary,
    movements: result.matched
      .filter((fn) => !stationarySet.has(fn.name))
      .map((fn) => ({
        name: fn.name,
        fromPosition: fn.before.position,
        toPosition: fn.after.position,
        fromMatchedPosition: result.order.beforeOrder.indexOf(fn.name),
        toMatchedPosition: ranks.get(fn.name) ?? 0,
      })),
    minimumMovements: values.length - execution.result.length,
  }
  return (
    <>
      <div className="lab-metrics">
        <span>
          Correspondentes <strong>{values.length}</strong>
        </span>
        <span>
          Comparações realizadas <strong>{execution.comparisons}</strong>
        </span>
        <span>
          Atualizações de L <strong>{execution.updates}</strong>
        </span>
        <span>
          Comprimento final <strong>{execution.result.length}</strong>
        </span>
        <span>
          Mín. movimentos{' '}
          <strong data-testid="lis-minimum">
            {values.length} − {execution.result.length} ={' '}
            {order.minimumMovements}
          </strong>
        </span>
        <span>
          Algoritmo + registro{' '}
          <strong>
            {execution.duration === 0
              ? '0 ms (resolução do relógio)'
              : `${execution.duration.toFixed(3)} ms`}
          </strong>
        </span>
      </div>
      {!animated && (
        <p className="notice warning">
          Passo a passo indisponível acima de {MAX_LIS_ELEMENTS} funções.
          Vetores completos disponíveis por páginas; nenhuma função foi
          descartada.
        </p>
      )}
      <PlaybackControls playback={playback} enabled={animated} />
      {animated && (
        <button
          onClick={() =>
            playback.seek(
              Math.max(
                0,
                steps.findIndex((step) => step.type === 'reconstruct'),
              ) + 1,
            )
          }
        >
          Iniciar reconstrução
        </button>
      )}
      <div className="lis-decision" role="status">
        {current?.type === 'compare' ? (
          <>
            <h3>
              Comparação i={current.i}, j={current.j}
            </h3>
            <p>
              {values[current.j]} &lt; {values[current.i]}:{' '}
              <strong>{current.grows ? 'verdadeiro' : 'falso'}</strong>. L[i]
              anterior = {current.previous}; candidato L[j]+1 ={' '}
              {current.candidate}.
            </p>
            <p>
              {current.updated
                ? `Atualizar L[${current.i}] = ${current.value}, predecessor = ${current.predecessor}.`
                : `Preservar L[${current.i}] = ${current.value}, predecessor = ${current.predecessor}.`}
            </p>
          </>
        ) : current?.type === 'endpoint' ? (
          <p>
            Final do índice i={current.i}. Melhor final até agora:{' '}
            {current.bestEnd}.
          </p>
        ) : current?.type === 'reconstruct' ? (
          <p>
            Reconstrução: índice {current.index} ({names[current.index]}),
            predecessor {state.predecessors[current.index]}. Subsequência
            parcial: [
            {state.reconstructed.map((index) => values[index]).join(', ')}].
          </p>
        ) : (
          <p>
            Inicialização: L[i] = 1 e predecessor[i] = −1 para todos os
            elementos. Avance para percorrer cada comparação, incluindo as que
            não atualizam.
          </p>
        )}
      </div>
      <div className="matrix-navigation">
        <label>
          Bloco de índices{' '}
          <select
            aria-label="Bloco de índices LIS"
            value={activePage}
            onChange={(event) => {
              setFollow(false)
              setPage(Number(event.target.value))
            }}
          >
            {Array.from(
              {
                length: Math.max(1, Math.ceil(values.length / LIST_PAGE_SIZE)),
              },
              (_, index) => (
                <option key={index} value={index}>
                  {index * LIST_PAGE_SIZE}–
                  {Math.min(
                    values.length - 1,
                    (index + 1) * LIST_PAGE_SIZE - 1,
                  )}
                </option>
              ),
            )}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={follow}
            onChange={(event) => {
              setPage(activePage)
              setFollow(event.target.checked)
            }}
          />
          Seguir índice atual
        </label>
      </div>
      <div
        className="lis-table-scroll"
        role="region"
        tabIndex={0}
        aria-label="Tabela e predecessores LIS"
      >
        <table className="lis-table">
          <caption>
            Tabela real da LIS · índices base 0 · −1 sem predecessor
          </caption>
          <thead>
            <tr>
              <th>Índice</th>
              {indices.map((index) => (
                <th
                  key={index}
                  className={index === activeIndex ? 'cell-current' : ''}
                >
                  {index}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ['Função', indices.map((index) => names[index])],
              ['Valor', indices.map((index) => values[index])],
              [
                'L',
                indices.map((index) =>
                  playback.position === 0 && animated ? '·' : state.dp[index],
                ),
              ],
              [
                'Predecessor',
                indices.map((index) =>
                  playback.position === 0 && animated
                    ? '·'
                    : state.predecessors[index],
                ),
              ],
            ].map(([label, cells]) => (
              <tr key={String(label)}>
                <th>{label}</th>
                {(cells as (string | number)[]).map((value, local) => {
                  const index = indices[local]
                  return (
                    <td
                      key={index}
                      className={`${reconstructed.has(index) ? 'cell-path' : ''} ${index === activeIndex ? 'cell-current' : ''} ${current?.type === 'compare' && index === current.j ? 'cell-dependency' : ''}`}
                      aria-label={`Índice ${index}, ${String(label)}: ${value}${index === activeIndex ? ', atual' : ''}${current?.type === 'compare' && index === current.j ? ', comparado' : ''}${reconstructed.has(index) ? ', reconstruído na LIS' : ''}`}
                      title={names[index]}
                    >
                      {value}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <svg
          role="img"
          aria-label="Setas de predecessores: cada seta parte de um índice e aponta para seu predecessor"
          viewBox={`0 0 ${Math.max(500, indices.length * 95)} 160`}
          className="predecessor-svg"
        >
          <defs>
            <marker
              id={id}
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path d="M0 0 L0 6 L7 3 z" fill="var(--accent)" />
            </marker>
          </defs>
          {indices.map((index, local) => {
            const previous = state.predecessors[index]
            const x = local * 95 + 45
            const localPrevious = previous - start
            return (
              <g key={index}>
                <circle
                  cx={x}
                  cy="115"
                  r="16"
                  className={
                    reconstructed.has(index) ? 'predecessor-selected' : ''
                  }
                />
                <text x={x} y="120" textAnchor="middle">
                  {index}
                </text>
                {previous >= start && previous < start + indices.length ? (
                  <path
                    d={`M${x} 95 Q${(x + localPrevious * 95 + 45) / 2} ${Math.max(10, 80 - (index - previous) * 8)} ${localPrevious * 95 + 45} 95`}
                    fill="none"
                    stroke="var(--accent)"
                    markerEnd={`url(#${id})`}
                  />
                ) : (
                  <text x={x} y="50" textAnchor="middle">
                    {previous === -1 ? '−1' : `→ ${previous} (outra página)`}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="legend">
        <span className="badge lab-current">Atual (i)</span>
        <span className="badge lab-dependency">Comparado (j)</span>
        <span className="badge preserved">Reconstruído na LIS</span>
      </div>
      <p className="caption">
        Final escolhido:{' '}
        {state.bestEnd === -1
          ? 'nenhum'
          : `${state.bestEnd} (${names[state.bestEnd]})`}
        . Reconstrução atual:{' '}
        {state.reconstructed.map((index) => names[index]).join(' · ') || '∅'}.
      </p>
      {finished && (
        <>
          <p className="lab-phase">
            Subsequência ótima: [{execution.result.elements.join(', ')}] ·
            Funções: {stationary.join(', ') || '∅'}. Mínimo de movimentos ={' '}
            {values.length} − {execution.result.length} ={' '}
            {order.minimumMovements}.
          </p>
          <MovementGraph order={order} result={result} />
        </>
      )}
      <RecurrencePanel algorithm="lis" />
    </>
  )
}
