import type { FunctionComparison } from '../types'
export function AlignedDiff({
  comparison,
}: {
  comparison: FunctionComparison
}) {
  const { alignment } = comparison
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
      <div className="token-diff">
        {(['before', 'after'] as const).map((side) => (
          <div key={side}>
            <h4>{side === 'before' ? 'Original' : 'Modificada'}</h4>
            <div
              className="token-flow"
              aria-label={`Tokens ${side === 'before' ? 'originais' : 'modificados'}`}
            >
              {alignment.operations.map((operation, index) => (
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
