import './visualization/lab.css'
import { useId, useState } from 'react'
import type { AnalysisResult, FunctionOrderAnalysis } from '../types'
const PAGE = 20
export function MovementGraph({
  order,
  result,
  compact = false,
}: {
  order: FunctionOrderAnalysis
  result?: AnalysisResult
  compact?: boolean
}) {
  const [selected, setSelected] = useState('')
  const [leftPage, setLeftPage] = useState(0)
  const [rightPage, setRightPage] = useState(0)
  const marker = useId().replace(/:/g, '')
  const stationary = new Set(order.stationary)
  const modified = new Set(
    result?.matched.filter((fn) => fn.modified).map((fn) => fn.name),
  )
  const left = order.beforeOrder.slice(leftPage * PAGE, (leftPage + 1) * PAGE)
  const right = order.afterOrder.slice(rightPage * PAGE, (rightPage + 1) * PAGE)
  const height = Math.max(1, left.length, right.length) * 50 + 35
  const match = result?.matched.find((fn) => fn.name === selected)
  function select(name: string) {
    setSelected(name)
    setLeftPage(Math.floor(order.beforeOrder.indexOf(name) / PAGE))
    setRightPage(Math.floor(order.afterOrder.indexOf(name) / PAGE))
  }
  return (
    <section className="movement-graph">
      <div className="section-heading">
        <h3>{compact ? 'Antes → Depois' : 'Grafo de movimentações'}</h3>
        <span>
          Mínimo: <strong>{order.minimumMovements} movimentos</strong>
        </span>
      </div>
      <p className="caption">
        Selecione uma função para acompanhar sua posição nas duas versões.
      </p>
      <div className="legend">
        <span className="badge preserved">
          {compact ? 'Ordem mantida' : 'Linha contínua · LIS'}
        </span>
        <span className="badge moved">Possível movimento</span>
        <span className="badge modified">Conteúdo alterado · M</span>
      </div>
      {(order.beforeOrder.length > PAGE || !compact) && (
        <div className="graph-navigation">
          {[leftPage, rightPage].map((page, column) => (
            <label key={column}>
              {column === 0 ? 'Ordem original' : 'Nova ordem'}
              <select
                aria-label={
                  column === 0
                    ? 'Página da ordem original'
                    : 'Página da nova ordem'
                }
                value={page}
                onChange={(event) =>
                  (column === 0 ? setLeftPage : setRightPage)(
                    Number(event.target.value),
                  )
                }
              >
                {Array.from(
                  {
                    length: Math.max(
                      1,
                      Math.ceil(order.beforeOrder.length / PAGE),
                    ),
                  },
                  (_, index) => (
                    <option key={index} value={index}>
                      {index * PAGE + 1}–
                      {Math.min(order.beforeOrder.length, (index + 1) * PAGE)}
                    </option>
                  ),
                )}
              </select>
            </label>
          ))}
        </div>
      )}
      {compact && (
        <div className="graph-column-labels">
          <span>Antes</span>
          <span>Depois</span>
        </div>
      )}
      <div
        className="graph-scroll"
        role="region"
        tabIndex={0}
        aria-label="Conexões de funções"
      >
        <svg
          viewBox={`0 0 900 ${height}`}
          className="movement-svg"
          role="group"
          aria-label="Grafo de correspondências"
        >
          <defs>
            <marker
              id={marker}
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L7,3 z" fill="context-stroke" />
            </marker>
          </defs>
          {left.map((name, index) => {
            const destination = right.indexOf(name)
            if (destination < 0)
              return (
                <text
                  key={name}
                  x="345"
                  y={index * 50 + 31}
                  className="svg-muted"
                >
                  fora desta página
                </text>
              )
            const color = modified.has(name)
              ? 'var(--yellow)'
              : stationary.has(name)
                ? 'var(--green)'
                : 'var(--purple)'
            return (
              <path
                key={name}
                data-connection={name}
                d={`M310 ${index * 50 + 25} C420 ${index * 50 + 25},480 ${destination * 50 + 25},590 ${destination * 50 + 25}`}
                fill="none"
                stroke={color}
                strokeWidth={selected === name ? 4 : 1.5}
                strokeDasharray={stationary.has(name) ? undefined : '6 4'}
                opacity={selected && selected !== name ? 0.25 : 1}
                markerEnd={`url(#${marker})`}
              />
            )
          })}
          {[left, right].map((names, column) =>
            names.map((name, index) => (
              <g
                key={`${column}-${name}`}
                role="button"
                tabIndex={0}
                aria-labelledby={`${marker}-${column}-${index}-name ${marker}-${column}-${index}-status`}
                aria-describedby={`${marker}-${column}-${index}-description`}
                aria-pressed={selected === name}
                onClick={() => select(name)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    select(name)
                  }
                }}
                className={`graph-node ${selected === name ? 'graph-selected' : ''}`}
              >
                <desc
                  style={{ display: 'none' }}
                  id={`${marker}-${column}-${index}-description`}
                >
                  Selecionar {name} na{' '}
                  {column === 0 ? 'ordem original' : 'nova ordem'} ·{' '}
                  {stationary.has(name)
                    ? compact
                      ? 'Manter'
                      : 'LIS'
                    : 'Mover'}
                  {modified.has(name) ? ' · Modificada' : ''}
                </desc>
                <rect
                  x={column === 0 ? 5 : 605}
                  y={index * 50 + 5}
                  width="290"
                  height="40"
                  rx="4"
                />
                <text
                  id={`${marker}-${column}-${index}-name`}
                  x={column === 0 ? 15 : 615}
                  y={index * 50 + 30}
                >
                  {(column === 0 ? leftPage : rightPage) * PAGE + index + 1}.{' '}
                  {name.length > 20 ? `${name.slice(0, 19)}…` : name}{' '}
                </text>
                <text
                  id={`${marker}-${column}-${index}-status`}
                  x={column === 0 ? 230 : 830}
                  y={index * 50 + 30}
                  className={
                    stationary.has(name) ? 'svg-preserved' : 'svg-moved'
                  }
                >
                  {stationary.has(name)
                    ? compact
                      ? 'Manter'
                      : 'LIS'
                    : 'Mover'}
                  {modified.has(name) ? ' M' : ''}
                </text>
              </g>
            )),
          )}
        </svg>
      </div>
      {order.beforeOrder.length > PAGE && (
        <p className="caption">
          Conexões entre páginas aparecem ao selecionar a função; os nomes
          completos estão nos detalhes e nas descrições acessíveis.
        </p>
      )}
      {selected && (
        <div className="graph-detail">
          <h4>{selected}()</h4>
          <p>
            Posição entre correspondentes:{' '}
            {order.beforeOrder.indexOf(selected) + 1} →{' '}
            {order.afterOrder.indexOf(selected) + 1}.{' '}
            {stationary.has(selected)
              ? 'Mantida na ordem relativa.'
              : 'Possível movimento na explicação mínima.'}{' '}
            {modified.has(selected)
              ? 'Tokens modificados.'
              : 'Tokens preservados.'}
          </p>
          {match && (
            <div className="token-diff">
              <pre className="source-preview">
                <code>{match.before.source}</code>
              </pre>
              <pre className="source-preview">
                <code>{match.after.source}</code>
              </pre>
            </div>
          )}
        </div>
      )}
      {result && !compact && (
        <div className="separate-functions">
          <div className="added">
            <strong>Adicionadas (fora da LIS)</strong>
            <p>{result.added.map((fn) => fn.name).join(', ') || 'Nenhuma'}</p>
          </div>
          <div className="removed">
            <strong>Removidas (fora da LIS)</strong>
            <p>{result.removed.map((fn) => fn.name).join(', ') || 'Nenhuma'}</p>
          </div>
        </div>
      )}
      {!compact && (
        <dl className="algorithm-facts">
          <div>
            <dt>Posições novas na ordem original (base 0)</dt>
            <dd>[{order.positions.join(', ')}]</dd>
          </div>
          <div>
            <dt>Funções mantidas na LIS</dt>
            <dd>{order.stationary.join(', ') || 'Nenhuma'}</dd>
          </div>
        </dl>
      )}
      <p className="caption">
        As linhas mostram uma explicação com o menor número de movimentos entre
        funções em comum. Outras explicações mínimas podem existir.
      </p>
    </section>
  )
}
