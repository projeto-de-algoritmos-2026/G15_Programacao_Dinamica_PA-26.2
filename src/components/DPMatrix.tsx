import type { AlignmentPoint } from '../types'
/** Contract reserved for the detailed visualization in stage 4. */
export interface DPMatrixProps {
  matrix: readonly (readonly number[])[]
  path: readonly AlignmentPoint[]
  rowLabels?: readonly string[]
  columnLabels?: readonly string[]
}
export function DPMatrix({ matrix, path }: DPMatrixProps) {
  return (
    <p className="caption">
      Matriz disponível: {matrix.length} × {matrix[0]?.length ?? 0} · caminho
      com {path.length} células. Visualização detalhada na etapa 4.
    </p>
  )
}
