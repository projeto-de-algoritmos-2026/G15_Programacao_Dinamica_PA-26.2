import type { LISStep } from '../types/visualization'
import type { LISResult } from '../types'

/**
 * dp[i] = 1 + max({dp[j] : j < i and values[j] < values[i]} union {0}).
 * predecessors[i] records the chosen j, or -1 when the sequence starts at i.
 * Strict increase; ties keep the first predecessor and first best endpoint.
 * Time O(n²), space O(n), including reconstruction.
 */
export function longestIncreasingSubsequence(
  values: readonly number[],
  onStep?: (step: LISStep) => void,
): LISResult {
  for (const value of values) {
    if (!Number.isFinite(value))
      throw new RangeError('LIS elements must be finite numbers.')
  }
  const dp = Array<number>(values.length).fill(1)
  const predecessors = Array<number>(values.length).fill(-1)
  let bestEnd = -1
  onStep?.({ type: 'initialize' })

  for (let i = 0; i < values.length; i++) {
    for (let j = 0; j < i; j++) {
      const grows = values[j] < values[i]
      const previous = dp[i]
      const candidate = dp[j] + 1
      const updated = grows && candidate > previous
      if (updated) {
        dp[i] = candidate
        predecessors[i] = j
      }
      onStep?.({
        type: 'compare',
        i,
        j,
        grows,
        previous,
        candidate,
        updated,
        value: dp[i],
        predecessor: predecessors[i],
      })
    }
    if (bestEnd === -1 || dp[i] > dp[bestEnd]) bestEnd = i
    onStep?.({ type: 'endpoint', i, bestEnd })
  }

  const indices: number[] = []
  for (let current = bestEnd; current !== -1; current = predecessors[current]) {
    indices.push(current)
    onStep?.({ type: 'reconstruct', index: current })
  }
  indices.reverse()
  return {
    length: indices.length,
    elements: indices.map((index) => values[index]),
    indices,
    dp,
    predecessors,
  }
}
