import type { AnalysisResult } from '../types'

/** Proporção de colunas com tokens iguais no alinhamento de todas as funções correspondentes. */
export function calculateMetrics(result: AnalysisResult) {
  let matches = 0
  let columns = 0
  for (const fn of result.matched) {
    for (const operation of fn.alignment.operations) {
      columns++
      if (operation.type === 'match') matches++
    }
  }
  return {
    total: result.matched.length + result.added.length + result.removed.length,
    preserved: result.matched.filter((fn) => !fn.modified).length,
    similarity: columns === 0 ? null : (100 * matches) / columns,
    matches,
    columns,
  }
}
