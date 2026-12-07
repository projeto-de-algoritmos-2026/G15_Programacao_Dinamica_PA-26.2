import { useState } from 'react'
import type { AlignmentPoint } from '../types'
import { MATRIX_PAGE_SIZE } from '../types/visualization'
export interface DPMatrixProps {
  matrix: readonly (readonly number[])[]
  path: readonly AlignmentPoint[]
  rowLabels?: readonly string[]
  columnLabels?: readonly string[]
  current?: AlignmentPoint
  processed?: ReadonlySet<string>
  dependencies?: readonly AlignmentPoint[]
  onSelect?: (point: AlignmentPoint) => void
}
export function DPMatrix({
  matrix,
  path,
  rowLabels = [],
  columnLabels = [],
  current,
  processed,
  dependencies = [],
  onSelect,
}: DPMatrixProps) {
  const [rowPage, setRowPage] = useState(0)
  const [columnPage, setColumnPage] = useState(0)
  const [follow, setFollow] = useState(true)
  const rows = matrix.length
  const columns = matrix[0]?.length ?? 0
  const rPage =
    follow && current ? Math.floor(current.row / MATRIX_PAGE_SIZE) : rowPage
  const cPage =
    follow && current
      ? Math.floor(current.column / MATRIX_PAGE_SIZE)
      : columnPage
  const rowStart = rPage * MATRIX_PAGE_SIZE
  const columnStart = cPage * MATRIX_PAGE_SIZE
  const pathKeys = new Set(path.map((point) => `${point.row},${point.column}`))
  const dependenciesKeys = new Set(
    dependencies.map((point) => `${point.row},${point.column}`),
  )
  return (
    <div className="matrix-view">
      <div className="matrix-navigation">
        <label>
          Bloco de linhas{' '}
          <select
            aria-label="Bloco de linhas"
            value={rPage}
            onChange={(event) => {
              setFollow(false)
              setRowPage(Number(event.target.value))
              setColumnPage(cPage)
            }}
          >
            {Array.from(
              { length: Math.ceil(rows / MATRIX_PAGE_SIZE) },
              (_, page) => (
                <option key={page} value={page}>
                  {page * MATRIX_PAGE_SIZE}–
                  {Math.min(rows - 1, (page + 1) * MATRIX_PAGE_SIZE - 1)}
                </option>
              ),
            )}
          </select>
        </label>
        <label>
          Bloco de colunas{' '}
          <select
            aria-label="Bloco de colunas"
            value={cPage}
            onChange={(event) => {
              setFollow(false)
              setColumnPage(Number(event.target.value))
              setRowPage(rPage)
            }}
          >
            {Array.from(
              { length: Math.ceil(columns / MATRIX_PAGE_SIZE) },
              (_, page) => (
                <option key={page} value={page}>
                  {page * MATRIX_PAGE_SIZE}–
                  {Math.min(columns - 1, (page + 1) * MATRIX_PAGE_SIZE - 1)}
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
              setRowPage(rPage)
              setColumnPage(cPage)
              setFollow(event.target.checked)
            }}
          />
          Seguir célula atual
        </label>
      </div>
      <p className="caption">
        Matriz completa {rows} × {columns}. Blocos de até 16 × 16 células, sem
        truncamento. Linhas: original; colunas: modificada. Selecione uma célula
        para inspecionar a recorrência.
      </p>
      <div
        className="matrix-scroll"
        role="region"
        style={{ maxHeight: rows <= MATRIX_PAGE_SIZE ? 'none' : undefined }}
        tabIndex={0}
        aria-label="Matriz de programação dinâmica"
      >
        <table className="dp-matrix">
          <caption className="sr-only">
            Matriz real do Sequence Alignment
          </caption>
          <thead>
            <tr>
              <th>i / j</th>
              {Array.from(
                { length: Math.min(MATRIX_PAGE_SIZE, columns - columnStart) },
                (_, index) => {
                  const j = columnStart + index
                  return (
                    <th key={j} title={columnLabels[j - 1]}>
                      {j}
                      <code>
                        {j === 0 ? '∅' : (columnLabels[j - 1] ?? '·')}
                      </code>
                    </th>
                  )
                },
              )}
            </tr>
          </thead>
          <tbody>
            {Array.from(
              { length: Math.min(MATRIX_PAGE_SIZE, rows - rowStart) },
              (_, index) => {
                const i = rowStart + index
                return (
                  <tr key={i}>
                    <th title={rowLabels[i - 1]}>
                      {i}
                      <code>{i === 0 ? '∅' : (rowLabels[i - 1] ?? '·')}</code>
                    </th>
                    {Array.from(
                      {
                        length: Math.min(
                          MATRIX_PAGE_SIZE,
                          columns - columnStart,
                        ),
                      },
                      (_, index) => {
                        const j = columnStart + index
                        const key = `${i},${j}`
                        const done = !processed || processed.has(key)
                        const active =
                          current?.row === i && current.column === j
                        const onPath = pathKeys.has(key)
                        const dependency = dependenciesKeys.has(key)
                        return (
                          <td key={j}>
                            <button
                              className={`${done ? 'cell-processed' : 'cell-pending'} ${active ? 'cell-current' : ''} ${onPath ? 'cell-path' : ''} ${dependency ? 'cell-dependency' : ''}`}
                              aria-label={`D[${i}][${j}] ${done ? matrix[i][j] : 'não processada'}${active ? ' · atual' : ''}${onPath ? ' · caminho ótimo' : ''}`}
                              aria-pressed={active}
                              onClick={() => onSelect?.({ row: i, column: j })}
                            >
                              {done ? matrix[i][j] : '·'}
                              {i === 0 && j === 0 ? (
                                <small>início</small>
                              ) : i === rows - 1 && j === columns - 1 ? (
                                <small>fim</small>
                              ) : onPath ? (
                                <small>●</small>
                              ) : null}
                            </button>
                          </td>
                        )
                      },
                    )}
                  </tr>
                )
              },
            )}
          </tbody>
        </table>
      </div>
      <div className="legend">
        <span className="badge">· Pendente</span>
        <span className="badge">Número: processada</span>
        <span className="badge lab-current">Atual</span>
        <span className="badge lab-dependency">Dependência</span>
        <span className="badge preserved">Caminho ótimo</span>
      </div>
    </div>
  )
}
