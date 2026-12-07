import { describe, expect, it } from 'vitest'
import { DEFAULT_ALIGNMENT_COSTS, sequenceAlignment } from '../src/algorithms/sequenceAlignment'
import type { AlignmentCosts, AlignmentResult } from '../src/types'

function verifyAlignment(before: readonly string[], after: readonly string[], result: AlignmentResult<string>) {
  expect(result.matrix).toHaveLength(before.length + 1)
  for (const row of result.matrix) expect(row).toHaveLength(after.length + 1)
  expect(result.path[0]).toEqual({ row: 0, column: 0 })
  expect(result.path.at(-1)).toEqual({ row: before.length, column: after.length })
  expect(result.path).toHaveLength(result.operations.length + 1)
  expect(result.operations.reduce((sum, operation) => sum + operation.cost, 0)).toBeCloseTo(result.totalCost)
  expect(result.operations.filter(operation => operation.beforeIndex !== null).map(operation => operation.before)).toEqual(before)
  expect(result.operations.filter(operation => operation.afterIndex !== null).map(operation => operation.after)).toEqual(after)
  expect(result.alignedBefore).toEqual(result.operations.map(operation => operation.before))
  expect(result.alignedAfter).toEqual(result.operations.map(operation => operation.after))
  result.operations.forEach((operation, index) => {
    const start = result.path[index]
    const end = result.path[index + 1]
    expect(end.row - start.row).toBe(operation.type === 'insertion' ? 0 : 1)
    expect(end.column - start.column).toBe(operation.type === 'deletion' ? 0 : 1)
    if (operation.beforeIndex !== null) expect(operation.beforeIndex).toBe(start.row)
    if (operation.afterIndex !== null) expect(operation.afterIndex).toBe(start.column)
    expect(result.matrix[end.row][end.column]).toBeCloseTo(result.matrix[start.row][start.column] + operation.cost)
  })
}

// Enumeração independente de todos os caminhos de edição, limitada intencionalmente a entradas pequenas.
function minimumCost(before: readonly string[], after: readonly string[], costs: AlignmentCosts): number {
  if (before.length === 0) return after.length * costs.gap
  if (after.length === 0) return before.length * costs.gap
  return Math.min(
    (before[0] === after[0] ? costs.match : costs.mismatch) + minimumCost(before.slice(1), after.slice(1), costs),
    costs.gap + minimumCost(before.slice(1), after, costs),
    costs.gap + minimumCost(before, after.slice(1), costs),
  )
}

describe('sequenceAlignment', () => {
  it('handles two empty sequences', () => {
    const result = sequenceAlignment<string>([], [])
    expect(result).toMatchObject({ totalCost: 0, matrix: [[0]], path: [{ row: 0, column: 0 }], operations: [], alignedBefore: [], alignedAfter: [] })
  })

  it.each([
    { before: [], after: ['a', 'b'], type: 'insertion' },
    { before: ['a', 'b'], after: [], type: 'deletion' },
  ])('handles an empty side with $type operations', ({ before, after, type }) => {
    const result = sequenceAlignment(before, after)
    expect(result.totalCost).toBe(4)
    expect(result.operations.map(operation => operation.type)).toEqual([type, type])
    verifyAlignment(before, after, result)
  })

  it('builds the complete matrix and diagonal reconstruction for identical sequences', () => {
    const result = sequenceAlignment(['a', 'b'], ['a', 'b'])
    expect(result.totalCost).toBe(0)
    expect(result.matrix).toEqual([[0, 2, 4], [2, 0, 2], [4, 2, 0]])
    expect(result.operations.map(operation => operation.type)).toEqual(['match', 'match'])
    verifyAlignment(['a', 'b'], ['a', 'b'], result)
  })

  it.each([
    { before: ['a', 'c'], after: ['a', 'b', 'c'], types: ['match', 'insertion', 'match'], cost: 2 },
    { before: ['a', 'b', 'c'], after: ['a', 'c'], types: ['match', 'deletion', 'match'], cost: 2 },
    { before: ['a', 'b'], after: ['a', 'c'], types: ['match', 'substitution'], cost: 3 },
  ])('classifies edits from $before to $after', ({ before, after, types, cost }) => {
    const result = sequenceAlignment(before, after)
    expect(result.totalCost).toBe(cost)
    expect(result.operations.map(operation => operation.type)).toEqual(types)
    verifyAlignment(before, after, result)
  })

  it('breaks optimal ties deterministically, preferring diagonal over gaps', () => {
    const result = sequenceAlignment(['a'], ['b'], { mismatch: 4 })
    expect(result.totalCost).toBe(4)
    expect(result.operations.map(operation => operation.type)).toEqual(['substitution'])
    expect(sequenceAlignment(['a', 'a'], ['a']).operations.map(operation => operation.type)).toEqual(['deletion', 'match'])
  })

  it('chooses gaps when a substitution is more expensive', () => {
    const result = sequenceAlignment(['a'], ['b'], { mismatch: 5 })
    expect(result.totalCost).toBe(4)
    expect(result.operations.map(operation => operation.type)).toEqual(['insertion', 'deletion'])
    verifyAlignment(['a'], ['b'], result)
  })

  it('supports nonzero match costs, fractional costs and free gaps', () => {
    expect(sequenceAlignment(['a'], ['a'], { match: 0.5 }).totalCost).toBe(0.5)
    const result = sequenceAlignment(['a', 'b'], ['c'], { gap: 0 })
    expect(result.totalCost).toBe(0)
    verifyAlignment(['a', 'b'], ['c'], result)
  })

  it('accepts a custom token equality predicate', () => {
    const result = sequenceAlignment([{ text: 'a', offset: 0 }], [{ text: 'a', offset: 20 }], {}, (left, right) => left.text === right.text)
    expect(result.totalCost).toBe(0)
    expect(result.operations[0].type).toBe('match')
  })

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])('rejects invalid costs (%s)', value => {
    for (const key of ['match', 'mismatch', 'gap'] as const) {
      expect(() => sequenceAlignment([], [], { [key]: value })).toThrow(RangeError)
    }
  })

  it('rejects numeric overflow instead of attempting an invalid backtrack', () => {
    expect(() => sequenceAlignment([], ['a', 'b'], { gap: Number.MAX_VALUE })).toThrow(RangeError)
  })

  it('does not mutate inputs or default costs', () => {
    const before = Object.freeze(['a', 'b'])
    const after = Object.freeze(['b'])
    sequenceAlignment(before, after, { gap: 1 })
    expect(before).toEqual(['a', 'b'])
    expect(after).toEqual(['b'])
    expect(DEFAULT_ALIGNMENT_COSTS).toEqual({ match: 0, mismatch: 3, gap: 2 })
  })

  it('agrees with exhaustive edit paths and reconstructs valid optimal paths', () => {
    const inputs = [[], ['a'], ['b'], ['a', 'a'], ['a', 'b'], ['b', 'a'], ['b', 'b']]
    const models = [DEFAULT_ALIGNMENT_COSTS, { match: 0, mismatch: 4, gap: 2 }, { match: 1, mismatch: 5, gap: 0.5 }]
    for (const costs of models) {
      for (const before of inputs) {
        for (const after of inputs) {
          const result = sequenceAlignment(before, after, costs)
          expect(result.totalCost).toBe(minimumCost(before, after, costs))
          verifyAlignment(before, after, result)
        }
      }
    }
  })
})
