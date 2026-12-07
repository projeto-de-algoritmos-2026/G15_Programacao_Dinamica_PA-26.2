import type { AlignmentStep } from '../types/visualization'
import type {
  AlignmentCosts,
  AlignmentOperation,
  AlignmentPoint,
  AlignmentResult,
} from '../types'

export const DEFAULT_ALIGNMENT_COSTS: Readonly<AlignmentCosts> = Object.freeze({
  match: 0,
  mismatch: 3,
  gap: 2,
})

/**
 * Alinhamento global dos prefixos before[0..i) e after[0..j), preenchido de baixo para cima.
 * D[i][0] = i * gap; D[0][j] = j * gap.
 * D[i][j] = min(D[i-1][j-1] + (equal ? match : mismatch),
 *               D[i-1][j] + gap, D[i][j-1] + gap).
 * Tempo e espaço: O((n + 1)(m + 1)), convencionalmente O(nm).
 * Em empates, a preferência é diagonal, remoção e inserção, nessa ordem.
 * O predicado de igualdade deve ser determinístico e ter custo O(1).
 */
export function sequenceAlignment<T>(
  before: readonly T[],
  after: readonly T[],
  customCosts: Partial<AlignmentCosts> = {},
  equals: (left: T, right: T) => boolean = Object.is,
  onStep?: (step: AlignmentStep) => void,
): AlignmentResult<T> {
  const costs = resolveAlignmentCosts(customCosts)

  const n = before.length
  const m = after.length
  const matrix = Array.from({ length: n + 1 }, () =>
    Array<number>(m + 1).fill(0),
  )
  onStep?.({ kind: 'origin', i: 0, j: 0, value: 0 })
  // Acumula as bordas com a mesma aritmética da recorrência e da reconstrução.
  // A multiplicação pode arredondar de forma diferente para custos de gap fracionários, como 0.1.
  for (let i = 1; i <= n; i++) {
    matrix[i][0] = matrix[i - 1][0] + costs.gap
    onStep?.({ kind: 'deletion-base', i, j: 0, value: matrix[i][0] })
  }
  for (let j = 1; j <= m; j++) {
    matrix[0][j] = matrix[0][j - 1] + costs.gap
    onStep?.({ kind: 'insertion-base', i: 0, j, value: matrix[0][j] })
  }

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const equal = equals(before[i - 1], after[j - 1])
      const diagonalCost = equal ? costs.match : costs.mismatch
      matrix[i][j] = Math.min(
        matrix[i - 1][j - 1] + diagonalCost,
        matrix[i - 1][j] + costs.gap,
        matrix[i][j - 1] + costs.gap,
      )
      if (onStep) onStep(describeAlignmentCell(i, j, matrix, costs, equal))
    }
  }
  if (!Number.isFinite(matrix[n][m])) {
    throw new RangeError('Alignment cost exceeds the numeric range.')
  }

  const operations: AlignmentOperation<T>[] = []
  const path: AlignmentPoint[] = []
  let i = n
  let j = m
  path.push({ row: i, column: j })
  while (i > 0 || j > 0) {
    const equal = i > 0 && j > 0 && equals(before[i - 1], after[j - 1])
    const diagonalCost = equal ? costs.match : costs.mismatch
    if (
      i > 0 &&
      j > 0 &&
      matrix[i][j] === matrix[i - 1][j - 1] + diagonalCost
    ) {
      operations.push({
        type: equal ? 'match' : 'substitution',
        beforeIndex: i - 1,
        afterIndex: j - 1,
        before: before[i - 1],
        after: after[j - 1],
        cost: diagonalCost,
      })
      i--
      j--
    } else if (
      i > 0 &&
      (j === 0 || matrix[i][j] === matrix[i - 1][j] + costs.gap)
    ) {
      operations.push({
        type: 'deletion',
        beforeIndex: i - 1,
        afterIndex: null,
        before: before[i - 1],
        after: null,
        cost: costs.gap,
      })
      i--
    } else {
      operations.push({
        type: 'insertion',
        beforeIndex: null,
        afterIndex: j - 1,
        before: null,
        after: after[j - 1],
        cost: costs.gap,
      })
      j--
    }
    path.push({ row: i, column: j })
  }
  operations.reverse()
  path.reverse()
  return {
    totalCost: matrix[n][m],
    costs,
    matrix,
    path,
    operations,
    alignedBefore: operations.map((operation) => operation.before),
    alignedAfter: operations.map((operation) => operation.after),
  }
}

/** Inspeciona um estado já calculado, sem preencher a matriz ou escolher outro caminho. */
export function describeAlignmentCell(
  i: number,
  j: number,
  matrix: readonly (readonly number[])[],
  costs: AlignmentCosts,
  equal = false,
): AlignmentStep {
  const value = matrix[i][j]
  if (i === 0 || j === 0)
    return {
      i,
      j,
      value,
      kind:
        i === 0 && j === 0
          ? 'origin'
          : j === 0
            ? 'deletion-base'
            : 'insertion-base',
    }
  const diagonalCost = equal ? costs.match : costs.mismatch
  const diagonal = matrix[i - 1][j - 1] + diagonalCost
  const deletion = matrix[i - 1][j] + costs.gap
  const insertion = matrix[i][j - 1] + costs.gap
  return {
    kind: 'cell',
    i,
    j,
    value,
    diagonalCost,
    diagonal,
    deletion,
    insertion,
    selected:
      value === diagonal
        ? equal
          ? 'match'
          : 'substitution'
        : value === deletion
          ? 'deletion'
          : 'insertion',
    ties: [diagonal, deletion, insertion].filter((cost) => cost === value)
      .length,
  }
}

/** Valida os custos mesmo quando a análise não tem funções correspondentes. */
export function resolveAlignmentCosts(
  customCosts: Partial<AlignmentCosts> = {},
): AlignmentCosts {
  const costs = { ...DEFAULT_ALIGNMENT_COSTS, ...customCosts }
  for (const value of [costs.match, costs.mismatch, costs.gap]) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(
        'Alignment costs must be finite, non-negative numbers.',
      )
    }
  }
  return costs
}
