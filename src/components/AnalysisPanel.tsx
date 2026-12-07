import { lazy, Suspense, useState } from 'react'
import { FileCode2, Move, Plus, Minus, Pencil } from 'lucide-react'
import type { AnalysisResult } from '../types'
import { calculateMetrics } from '../utils/metrics'
import { AlignedDiff } from './AlignedDiff'
import { MovementGraph } from './MovementGraph'
const AlgorithmLab = lazy(() =>
  import('./visualization/AlgorithmLab').then((module) => ({
    default: module.AlgorithmLab,
  })),
)
export type AnalysisTab = 'overview' | 'diff' | 'movements'
const tabs: [AnalysisTab, string][] = [
  ['overview', 'Funções'],
  ['diff', 'O que mudou'],
  ['movements', 'Ordem das funções'],
]
export function AnalysisPanel({
  result,
  duration,
  tab,
  onTab,
}: {
  result: AnalysisResult
  duration: number
  tab: AnalysisTab
  onTab: (tab: AnalysisTab) => void
}) {
  const hasChanges =
    result.summary.added +
      result.summary.removed +
      result.summary.modified +
      result.order.minimumMovements >
    0
  const [filter, setFilter] = useState(hasChanges ? 'changes' : 'all')
  const [selection, setSelection] = useState('')
  const [labOpen, setLabOpen] = useState(false)
  const rows = [
    ...result.matched.map((fn) => ({
      name: fn.name,
      fn: fn.after,
      comparison: fn,
      added: false,
      removed: false,
      modified: fn.modified,
      reordered: fn.reordered,
      preserved: !fn.modified,
    })),
    ...result.added.map((fn) => ({
      name: fn.name,
      fn,
      comparison: null,
      added: true,
      removed: false,
      modified: false,
      reordered: false,
      preserved: false,
    })),
    ...result.removed.map((fn) => ({
      name: fn.name,
      fn,
      comparison: null,
      added: false,
      removed: true,
      modified: false,
      reordered: false,
      preserved: false,
    })),
  ]
  const visible = rows.filter(
    (row) =>
      filter === 'all' ||
      (filter === 'changes'
        ? row.added || row.removed || row.modified || row.reordered
        : row[
            filter as
              'added' | 'removed' | 'modified' | 'reordered' | 'preserved'
          ]),
  )
  const selected = visible.find((row) => row.name === selection) ?? visible[0]
  const metrics = calculateMetrics(result)
  function changeTab(next: AnalysisTab) {
    setLabOpen(false)
    onTab(next)
  }
  return (
    <section className="analysis" id="analysis" aria-labelledby="results-title">
      <div className="results-heading">
        <div>
          <h2 id="results-title" className="step-title">
            <span>3</span>Veja o resultado
          </h2>
        </div>
      </div>
      <p className="result-summary">
        {!rows.length
          ? 'Nenhuma função encontrada para comparar.'
          : hasChanges
            ? 'Encontramos mudanças. Escolha uma função abaixo para ver os detalhes.'
            : 'Nenhuma mudança encontrada nas funções comparadas. Espaços e comentários são ignorados.'}
      </p>
      {!!rows.length && (
        <div className="metrics">
          {[
            {
              label: 'Adicionadas',
              value: result.summary.added,
              icon: Plus,
              kind: 'added',
            },
            {
              label: 'Removidas',
              value: result.summary.removed,
              icon: Minus,
              kind: 'removed',
            },
            {
              label: 'Alteradas',
              value: result.summary.modified,
              icon: Pencil,
              kind: 'modified',
            },
            {
              label: 'Movimentos mínimos',
              value: result.order.minimumMovements,
              icon: Move,
              kind: 'moved',
            },
          ].map((metric) => (
            <div className={`metric ${metric.kind}`} key={metric.label}>
              <span>
                <metric.icon size={15} />
                {metric.label}
              </span>
              <strong>{metric.value}</strong>
            </div>
          ))}
        </div>
      )}
      {!!rows.length && (
        <div className="tabs" role="tablist" aria-label="Resultados">
          {tabs.map(([key, label], index) => (
            <button
              key={key}
              id={`tab-${key}`}
              role="tab"
              aria-selected={tab === key}
              aria-controls="result-content"
              tabIndex={tab === key ? 0 : -1}
              onKeyDown={(event) => {
                const next =
                  event.key === 'ArrowRight'
                    ? (index + 1) % tabs.length
                    : event.key === 'ArrowLeft'
                      ? (index + tabs.length - 1) % tabs.length
                      : event.key === 'Home'
                        ? 0
                        : event.key === 'End'
                          ? tabs.length - 1
                          : -1
                if (next !== -1) {
                  event.preventDefault()
                  changeTab(tabs[next][0])
                  document.getElementById(`tab-${tabs[next][0]}`)?.focus()
                }
              }}
              onClick={() => changeTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div
        role={rows.length ? 'tabpanel' : undefined}
        id="result-content"
        aria-labelledby={rows.length ? `tab-${tab}` : undefined}
        className="result-content"
      >
        {!rows.length ? (
          <div className="empty-state">
            <FileCode2 size={28} />
            <h3>Use funções com nome</h3>
            <p>
              A comparação reconhece funções declaradas diretamente no arquivo,
              como:
            </p>
            <code>function calcular() {'{ return 10; }'}</code>
            <p>
              Funções de seta e métodos de classes ainda não são comparados.
            </p>
          </div>
        ) : tab === 'movements' ? (
          result.matched.length ? (
            <MovementGraph order={result.order} result={result} compact />
          ) : (
            <div className="empty-state">
              <h3>Sem funções em comum</h3>
              <p>
                Para comparar a ordem, as duas versões precisam ter funções com
                o mesmo nome.
              </p>
            </div>
          )
        ) : (
          <div className="function-layout">
            <aside className="function-list">
              <label htmlFor="filter">Escolha uma função</label>
              <select
                id="filter"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                {[
                  ['changes', 'Somente com mudanças'],
                  ['all', 'Todas as funções'],
                  ['added', 'Adicionadas'],
                  ['removed', 'Removidas'],
                  ['modified', 'Alteradas'],
                  ['reordered', 'Reordenadas'],
                  ['preserved', 'Mesmo conteúdo'],
                ].map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <div className="function-buttons">
                {visible.map((row) => (
                  <button
                    key={row.name}
                    aria-pressed={selected?.name === row.name}
                    onClick={() => setSelection(row.name)}
                  >
                    <code>{row.name}()</code>
                    <span className="function-tags">
                      {row.added && (
                        <span className="badge added">Adicionada</span>
                      )}
                      {row.removed && (
                        <span className="badge removed">Removida</span>
                      )}
                      {row.modified && (
                        <span className="badge modified">Alterada</span>
                      )}
                      {row.reordered && (
                        <span className="badge moved">Reordenada</span>
                      )}
                      {row.preserved && (
                        <span className="badge preserved">Mesmo conteúdo</span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
              {!visible.length && (
                <p className="caption">
                  Nenhuma função neste filtro. Escolha “Todas as funções”.
                </p>
              )}
            </aside>
            <article className="function-detail">
              {selected ? (
                <>
                  <div className="section-heading">
                    <h3>{selected.name}()</h3>
                  </div>
                  <p className="detail-description">
                    {selected.added
                      ? 'Esta função foi adicionada na versão Depois.'
                      : selected.removed
                        ? 'Esta função aparece apenas na versão Antes.'
                        : `${selected.modified ? 'O conteúdo desta função mudou.' : 'O conteúdo é igual, ignorando espaços e comentários.'}${selected.reordered ? ' Ela também faz parte de uma explicação mínima para a mudança de ordem.' : ''}`}
                  </p>
                  {tab === 'diff' && selected.comparison ? (
                    <AlignedDiff
                      key={selected.name}
                      comparison={selected.comparison}
                    />
                  ) : (
                    <>
                      {selected.comparison && selected.modified && (
                        <div className="detail-actions">
                          <button onClick={() => changeTab('diff')}>
                            Destacar o que mudou
                          </button>
                        </div>
                      )}
                      <div className="token-diff source-comparison">
                        {(['before', 'after'] as const).map((side) => {
                          const fn = selected.comparison
                            ? selected.comparison[side]
                            : (
                                  side === 'before'
                                    ? selected.removed
                                    : selected.added
                                )
                              ? selected.fn
                              : null
                          return (
                            <div key={side}>
                              <h4>{side === 'before' ? 'Antes' : 'Depois'}</h4>
                              {fn ? (
                                <pre
                                  className={`source-preview ${selected.added ? 'added' : selected.removed ? 'removed' : ''}`}
                                >
                                  <code>{fn.source}</code>
                                </pre>
                              ) : (
                                <p className="source-absent">
                                  Esta função não está nesta versão.
                                </p>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <p className="caption">
                  Escolha outro filtro para ver as funções.
                </p>
              )}
            </article>
          </div>
        )}
      </div>
      <div className="result-extras">
        <details className="result-details">
          <summary>Detalhes da comparação</summary>
          <dl className="algorithm-facts">
            <div>
              <dt>Funções antes / depois</dt>
              <dd>
                {result.summary.totalBefore} / {result.summary.totalAfter}
              </dd>
            </div>
            <div>
              <dt>Funções com mesmo conteúdo</dt>
              <dd>{metrics.preserved}</dd>
            </div>
            <div>
              <dt>Similaridade dos tokens correspondentes</dt>
              <dd>
                {metrics.similarity === null
                  ? 'Sem funções em comum'
                  : `${metrics.similarity.toFixed(1)}%`}
              </dd>
            </div>
            <div>
              <dt>Tempo de comparação local</dt>
              <dd>{duration.toFixed(1)} ms</dd>
            </div>
          </dl>
          <p className="caption">
            A similaridade mede tokens iguais sobre as posições alinhadas. Uma
            função pode mudar de conteúdo e de ordem ao mesmo tempo. Os
            movimentos indicam uma explicação mínima possível, sem reconstruir o
            histórico real de edição.
          </p>
        </details>
        {!!result.matched.length && (
          <details
            className="result-details"
            open={labOpen}
            onToggle={(event) => setLabOpen(event.currentTarget.open)}
          >
            <summary>Entender os algoritmos (opcional)</summary>
            {labOpen && (
              <Suspense
                fallback={<p className="caption">Carregando visualizações…</p>}
              >
                <AlgorithmLab result={result} />
              </Suspense>
            )}
          </details>
        )}
      </div>
      <footer className="analysis-footer">
        Compara funções com nome no nível principal do arquivo. Código fora
        delas não é comparado. Conteúdo igual não garante o mesmo comportamento.
      </footer>
    </section>
  )
}
