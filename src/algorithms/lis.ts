import type { LISResult } from '../types'

/**
 * dp[i] = 1 + max({dp[j] : j < i and values[j] < values[i]} union {0}).
 * predecessors[i] records the chosen j, or -1 when the sequence starts at i.
 * Strict increase; ties keep the first predecessor and first best endpoint.
 * Time O(n²), space O(n), including reconstruction.
 */
export function longestIncreasingSubsequence(values: readonly number[]): LISResult {
  if (values.some(value => !Number.isFinite(value))) {
    throw new RangeError('LIS elements must be finite numbers.')
  }
  const dp = Array<number>(values.length).fill(1)
  const predecessors = Array<number>(values.length).fill(-1)
  let bestEnd = -1

  for (let i = 0; i < values.length; i++) {
    for (let j = 0; j < i; j++) {
      if (values[j] < values[i] && dp[j] + 1 > dp[i]) {
        dp[i] = dp[j] + 1
        predecessors[i] = j
      }
    }
    if (bestEnd === -1 || dp[i] > dp[bestEnd]) bestEnd = i
  }

  const indices: number[] = []
  for (let current = bestEnd; current !== -1; current = predecessors[current]) {
    indices.push(current)
  }
  indices.reverse()
  return {
    length: indices.length,
    elements: indices.map(index => values[index]),
    indices,
    dp,
    predecessors,
  }
}
