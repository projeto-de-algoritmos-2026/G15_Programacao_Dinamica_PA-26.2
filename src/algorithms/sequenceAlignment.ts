import type { AlignmentCosts, AlignmentOperation, AlignmentPoint, AlignmentResult } from '../types'

export const DEFAULT_ALIGNMENT_COSTS: Readonly<AlignmentCosts> = Object.freeze({
  match: 0,
  mismatch: 3,
  gap: 2,
})

/**
 * Bottom-up global alignment of before[0..i) and after[0..j).
 * D[i][0] = i * gap; D[0][j] = j * gap.
 * D[i][j] = min(D[i-1][j-1] + (equal ? match : mismatch),
 *               D[i-1][j] + gap, D[i][j-1] + gap).
 * Time and space: O((n + 1)(m + 1)), conventionally O(nm).
 * Ties prefer diagonal, then deletion, then insertion.
 * The equality predicate must be deterministic and O(1).
 */
export function sequenceAlignment<T>(
  before: readonly T[],
  after: readonly T[],
  customCosts: Partial<AlignmentCosts> = {},
  equals: (left: T, right: T) => boolean = Object.is,
): AlignmentResult<T> {
  const costs = { ...DEFAULT_ALIGNMENT_COSTS, ...customCosts }
  for (const value of [costs.match, costs.mismatch, costs.gap]) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError('Alignment costs must be finite, non-negative numbers.')
    }
  }

  const n = before.length
  const m = after.length
  const matrix = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0))
  for (let i = 1; i <= n; i++) matrix[i][0] = i * costs.gap
  for (let j = 1; j <= m; j++) matrix[0][j] = j * costs.gap

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const diagonalCost = equals(before[i - 1], after[j - 1]) ? costs.match : costs.mismatch
      matrix[i][j] = Math.min(
        matrix[i - 1][j - 1] + diagonalCost,
        matrix[i - 1][j] + costs.gap,
        matrix[i][j - 1] + costs.gap,
      )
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
    if (i > 0 && j > 0 && matrix[i][j] === matrix[i - 1][j - 1] + diagonalCost) {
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
    } else if (i > 0 && matrix[i][j] === matrix[i - 1][j] + costs.gap) {
      operations.push({ type: 'deletion', beforeIndex: i - 1, afterIndex: null, before: before[i - 1], after: null, cost: costs.gap })
      i--
    } else {
      operations.push({ type: 'insertion', beforeIndex: null, afterIndex: j - 1, before: null, after: after[j - 1], cost: costs.gap })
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
    alignedBefore: operations.map(operation => operation.before),
    alignedAfter: operations.map(operation => operation.after),
  }
}
