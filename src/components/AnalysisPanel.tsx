import { useState } from 'react'
import {
  Check,
  FileCode2,
  GitCompareArrows,
  Move,
  Plus,
  Minus,
  Pencil,
  ShieldCheck,
} from 'lucide-react'
import type { AnalysisResult } from '../types'
import { calculateMetrics } from '../utils/metrics'
import { AlignedDiff } from './AlignedDiff'
import { MovementGraph } from './MovementGraph'
import { DPMatrix } from './DPMatrix'
export type AnalysisTab = 'overview' | 'diff' | 'movements' | 'algorithms'
const tabs: [AnalysisTab, string][] = [
  ['overview', 'Visão geral'],
  ['diff', 'Alterações de código'],
  ['movements', 'Movimentações'],
  ['algorithms', 'Algoritmos'],
]
export function AnalysisPanel({
  result,
  duration,
  tab,
  onTab,
}: {
  result: AnalysisResult | null
  duration: number
  tab: AnalysisTab
  onTab: (tab: AnalysisTab) => void
}) {
  const [filter, setFilter] = useState('all')
  const [selection, setSelection] = useState('')
  const rows = result
    ? [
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
    : []
  const visible = rows.filter(
    (row) =>
      filter === 'all' ||
      row[
        filter as 'added' | 'removed' | 'modified' | 'reordered' | 'preserved'
      ],
  )
  const selected = visible.find((row) => row.name === selection) ?? visible[0]
  const metrics = result ? calculateMetrics(result) : null
  return (
    <section className="analysis" id="analysis">
      <div className="results-heading">
        <div>
          <GitCompareArrows size={19} />
          <h2>Resultados da análise</h2>
        </div>
        <span className="caption">
          {result
            ? `${duration.toFixed(1)} ms · execução local`
            : 'Pronto para comparar'}
        </span>
      </div>
      {result && metrics && (
        <>
          <div className="metrics">
            {[
              {
                label: 'Funções analisadas',
                value: metrics.total,
                icon: FileCode2,
                kind: '',
              },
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
                label: 'Modificadas',
                value: result.summary.modified,
                icon: Pencil,
                kind: 'modified',
              },
              {
                label: 'Funções preservadas',
                value: metrics.preserved,
                icon: ShieldCheck,
                kind: 'preserved',
              },
              {
                label: 'Mín. movimentos',
                value: result.order.minimumMovements,
                icon: Move,
                kind: 'moved',
              },
              {
                label: 'Similaridade lexical',
                value:
                  metrics.similarity === null
                    ? '—'
                    : `${metrics.similarity.toFixed(1)}%`,
                icon: Check,
                kind: '',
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
          <p className="caption metrics-note">
            {result.summary.totalBefore} funções na original ·{' '}
            {result.summary.totalAfter} na modificada. Total = correspondentes +
            adicionadas + removidas. Preservadas = funções com tokens iguais,
            incluindo reordenadas. Modificações e movimentos podem se sobrepor.
          </p>
        </>
      )}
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
                onTab(tabs[next][0])
                document.getElementById(`tab-${tabs[next][0]}`)?.focus()
              }
            }}
            onClick={() => onTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id="result-content"
        aria-labelledby={`tab-${tab}`}
        className="result-content"
      >
        {tab === 'algorithms' ? (
          <div className="algorithm-columns">
            <article>
              <span className="eyebrow">01 / CONTEÚDO</span>
              <h3>Sequence Alignment</h3>
              <p>
                Alinha os tokens das funções correspondentes por programação
                dinâmica bottom-up. Reconstrói matches, inserções, remoções e
                substituições com menor custo.
              </p>
              <dl className="algorithm-facts">
                <div>
                  <dt>Tempo / espaço</dt>
                  <dd>O(nm) / O(nm)</dd>
                </div>
                <div>
                  <dt>Match / mismatch / gap</dt>
                  <dd>0 / 3 / 2</dd>
                </div>
              </dl>
              {selected?.comparison && (
                <DPMatrix
                  matrix={selected.comparison.alignment.matrix}
                  path={selected.comparison.alignment.path}
                />
              )}
            </article>
            <article>
              <span className="eyebrow">02 / ORGANIZAÇÃO</span>
              <h3>Longest Increasing Subsequence</h3>
              <p>
                Encontra uma maior subsequência estritamente crescente nas
                posições das correspondentes. Seu complemento fornece um
                conjunto mínimo de funções a mover.
              </p>
              <dl className="algorithm-facts">
                <div>
                  <dt>Tempo / espaço</dt>
                  <dd>O(k²) / O(k)</dd>
                </div>
                <div>
                  <dt>Mínimo de movimentos</dt>
                  <dd>
                    {result
                      ? `${result.summary.matched} − ${result.order.lis.length} = ${result.order.minimumMovements}`
                      : 'k − comprimento da LIS'}
                  </dd>
                </div>
              </dl>
            </article>
          </div>
        ) : !result ? (
          <div className="empty-state">
            <GitCompareArrows size={30} />
            <h3>Veja o que mudou entre duas versões</h3>
            <p>
              Cole seu JavaScript ou carregue um exemplo e selecione Analisar
              código.
            </p>
            <span>Sequence Alignment para conteúdo · LIS para organização</span>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <FileCode2 size={28} />
            <h3>Nenhuma função suportada encontrada</h3>
            <p>
              Use declarações nomeadas no nível superior, como function
              calcular() {'{}'}. Arrow functions e métodos não são extraídos.
            </p>
          </div>
        ) : tab === 'movements' ? (
          result.matched.length ? (
            <MovementGraph order={result.order} />
          ) : (
            <div className="empty-state">
              <h3>Não há funções correspondentes</h3>
              <p>
                Movimentações exigem nomes únicos presentes nas duas versões.
              </p>
            </div>
          )
        ) : (
          <div className="function-layout">
            <aside className="function-list">
              <label htmlFor="filter">Filtrar funções</label>
              <select
                id="filter"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                {[
                  ['all', 'Todas'],
                  ['added', 'Adicionadas'],
                  ['removed', 'Removidas'],
                  ['modified', 'Modificadas'],
                  ['reordered', 'Reordenadas'],
                  ['preserved', 'Tokens preservados'],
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
                        <span className="badge modified">Modificada</span>
                      )}
                      {row.reordered && (
                        <span className="badge moved">Reordenada</span>
                      )}
                      {row.preserved && (
                        <span className="badge preserved">Preservada</span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
              {!visible.length && (
                <p className="caption">Nenhuma função neste filtro.</p>
              )}
            </aside>
            <article className="function-detail">
              {selected ? (
                <>
                  <div className="section-heading">
                    <h3>{selected.name}()</h3>
                    <span className="caption">
                      Linhas {selected.fn.startLine}–{selected.fn.endLine}
                    </span>
                  </div>
                  {tab === 'diff' && selected.comparison ? (
                    <AlignedDiff comparison={selected.comparison} />
                  ) : (
                    <>
                      <p className="detail-description">
                        {selected.added
                          ? 'Função presente somente na versão modificada.'
                          : selected.removed
                            ? 'Função presente somente na versão original.'
                            : `${selected.modified ? 'Alterações de tokens identificadas.' : 'Sequência de tokens preservada.'} ${selected.reordered ? 'Incluída no conjunto mínimo de possíveis movimentos.' : 'Mantida na ordem relativa da explicação selecionada.'}`}
                      </p>
                      {selected.comparison && (
                        <div className="detail-actions">
                          <span>
                            Custo de alinhamento{' '}
                            <strong>
                              {selected.comparison.alignment.totalCost}
                            </strong>
                          </span>
                          <button onClick={() => onTab('diff')}>
                            Ver alterações de tokens
                          </button>
                        </div>
                      )}
                      <pre
                        className={`source-preview ${selected.added ? 'added' : selected.removed ? 'removed' : ''}`}
                      >
                        <code>{selected.fn.source}</code>
                      </pre>
                    </>
                  )}
                </>
              ) : (
                <p>Selecione outro filtro para visualizar funções.</p>
              )}
            </article>
          </div>
        )}
      </div>
      <footer className="analysis-footer">
        Similaridade textual não representa equivalência semântica. A análise
        considera apenas declarações nomeadas no nível superior.
      </footer>
    </section>
  )
}
