import { useState } from 'react'
import type { FunctionComparison } from '../types'
export function AlignedDiff({
  comparison,
}: {
  comparison: FunctionComparison
}) {
  const { alignment } = comparison
  const [storedPage, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(alignment.operations.length / 80))
  const page = Math.min(storedPage, pages - 1)
  const visibleOperations = alignment.operations.slice(
    page * 80,
    (page + 1) * 80,
  )
  const labels = {
    match: 'Match · preservado',
    insertion: 'Insertion · adicionado',
    deletion: 'Deletion · removido',
    substitution: 'Substitution · substituído',
  }
  return (
    <section>
      <div className="section-heading">
        <h3>Alinhamento de tokens</h3>
        <span>
          Custo total: <strong>{alignment.totalCost}</strong>
        </span>
      </div>
      <div className="legend">
        {Object.entries(labels).map(([type, label]) => (
          <span key={type} className={`badge ${type}`}>
            {label}
          </span>
        ))}
      </div>
      <label className="lab-select">
        Página do alinhamento ({alignment.operations.length} operações, até 80
        por página)
        <select
          aria-label="Página do alinhamento"
          value={page}
          onChange={(event) => setPage(Number(event.target.value))}
        >
          {Array.from({ length: pages }, (_, index) => (
            <option key={index} value={index}>
              {index + 1} / {pages}
            </option>
          ))}
        </select>
      </label>
      <div className="token-diff">
        {(['before', 'after'] as const).map((side) => (
          <div key={side}>
            <h4>{side === 'before' ? 'Original' : 'Modificada'}</h4>
            <div
              className="token-flow"
              role="group"
              aria-label={`Tokens ${side === 'before' ? 'originais' : 'modificados'}`}
            >
              {visibleOperations.map((operation, index) => (
                <code
                  key={index}
                  className={`diff-token ${operation.type}`}
                  title={`${labels[operation.type]} · custo ${operation.cost}`}
                >
                  <span className="sr-only">{labels[operation.type]}: </span>
                  {operation[side]?.value ?? '∅'}
                </code>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="caption">
        Espaços entre tokens são visuais. ∅ indica um gap. Operações calculadas
        pelo Sequence Alignment do projeto.
      </p>
    </section>
  )
}
