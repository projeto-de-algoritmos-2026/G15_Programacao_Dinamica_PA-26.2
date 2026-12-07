import type { FunctionOrderAnalysis } from '../types'
export function MovementGraph({ order }: { order: FunctionOrderAnalysis }) {
  const stationary = new Set(order.stationary)
  return (
    <section>
      <div className="section-heading">
        <h3>Ordem relativa das correspondentes</h3>
        <span>
          Mínimo: <strong>{order.minimumMovements} movimentos</strong>
        </span>
      </div>
      <p className="caption">
        Uma explicação mínima possível. Adições e remoções não entram nesta
        sequência.
      </p>
      <div className="legend">
        <span className="badge preserved">LIS · ordem mantida</span>
        <span className="badge moved">Possível movimento</span>
      </div>
      <div className="order-columns">
        {[order.beforeOrder, order.afterOrder].map((names, column) => (
          <div key={column}>
            <h4>{column === 0 ? 'Ordem original' : 'Nova ordem'}</h4>
            <ol>
              {names.map((name) => (
                <li
                  key={name}
                  className={
                    stationary.has(name) ? 'order-stationary' : 'order-moved'
                  }
                >
                  <code>{name}()</code>
                  <span
                    className={`badge ${stationary.has(name) ? 'preserved' : 'moved'}`}
                  >
                    {stationary.has(name) ? 'LIS' : 'Mover'}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <dl className="algorithm-facts">
        <div>
          <dt>Sequência de posições (base 0)</dt>
          <dd>[{order.positions.join(', ')}]</dd>
        </div>
        <div>
          <dt>LIS encontrada · comprimento {order.lis.length}</dt>
          <dd>[{order.lis.elements.join(', ')}]</dd>
        </div>
        <div>
          <dt>Funções na LIS</dt>
          <dd>{order.stationary.join(', ') || 'Nenhuma'}</dd>
        </div>
      </dl>
      <p className="caption">
        O conjunto escolhido não determina quais operações históricas o
        desenvolvedor realizou.
      </p>
    </section>
  )
}
