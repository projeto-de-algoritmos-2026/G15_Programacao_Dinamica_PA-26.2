import { describe, expect, it } from 'vitest'
import { longestIncreasingSubsequence } from '../src/algorithms/lis'

function exhaustiveLength(values: readonly number[]): number {
  let maximum = 0
  for (let mask = 0; mask < 2 ** values.length; mask++) {
    const candidate = values.filter((_, index) => (mask & (1 << index)) !== 0)
    if (candidate.every((value, index) => index === 0 || value > candidate[index - 1])) {
      maximum = Math.max(maximum, candidate.length)
    }
  }
  return maximum
}

describe('longestIncreasingSubsequence', () => {
  it('returns empty reconstruction and vectors for empty input', () => {
    expect(longestIncreasingSubsequence([])).toEqual({ length: 0, elements: [], indices: [], dp: [], predecessors: [] })
  })

  it('keeps an increasing sequence in full', () => {
    expect(longestIncreasingSubsequence([1, 2, 3])).toEqual({ length: 3, elements: [1, 2, 3], indices: [0, 1, 2], dp: [1, 2, 3], predecessors: [-1, 0, 1] })
  })

  it('keeps the first endpoint of a decreasing sequence', () => {
    expect(longestIncreasingSubsequence([3, 2, 1])).toEqual({ length: 1, elements: [3], indices: [0], dp: [1, 1, 1], predecessors: [-1, -1, -1] })
  })

  it('reconstructs an optimal subsequence through predecessors', () => {
    expect(longestIncreasingSubsequence([3, 1, 2, 5, 4])).toEqual({ length: 3, elements: [1, 2, 5], indices: [1, 2, 3], dp: [1, 1, 2, 3, 3], predecessors: [-1, -1, 1, 2, 2] })
  })

  it('requires strict increase and resolves duplicate values deterministically', () => {
    expect(longestIncreasingSubsequence([2, 2, 2]).indices).toEqual([0])
    expect(longestIncreasingSubsequence([1, 1, 2]).indices).toEqual([0, 2])
  })

  it('supports negative numbers, fractions and a singleton without mutation', () => {
    const values = Object.freeze([-3, -1.5, -2, 0])
    expect(longestIncreasingSubsequence(values).elements).toEqual([-3, -1.5, 0])
    expect(values).toEqual([-3, -1.5, -2, 0])
    expect(longestIncreasingSubsequence([42]).predecessors).toEqual([-1])
  })

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])('rejects a non-finite element (%s)', value => {
    expect(() => longestIncreasingSubsequence([0, value])).toThrow(RangeError)
  })

  it('agrees with exhaustive subsequences and returns a consistent predecessor chain', () => {
    const inputs = [[], [1], [1, 1], [4, 3, 2, 1], [1, 2, 3, 4], [2, 5, 1, 3, 4], [3, 0, 2, 1, 4, 2], [7, 2, 3, 1, 5, 4, 6]]
    for (const values of inputs) {
      const result = longestIncreasingSubsequence(values)
      expect(result.length).toBe(exhaustiveLength(values))
      expect(result.elements).toEqual(result.indices.map(index => values[index]))
      result.indices.forEach((index, order) => {
        expect(result.predecessors[index]).toBe(order === 0 ? -1 : result.indices[order - 1])
        expect(result.dp[index]).toBe(order + 1)
        if (order > 0) {
          expect(index).toBeGreaterThan(result.indices[order - 1])
          expect(values[index]).toBeGreaterThan(result.elements[order - 1])
        }
      })
    }
  })
})
