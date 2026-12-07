import { sequenceAlignment } from './sequenceAlignment'
import { longestIncreasingSubsequence } from './lis'
import { tokensEqual } from '../core/tokenComparison'
import type { AlignmentCosts, CodeToken } from '../types'
import { MAX_ALIGNMENT_STEPS, MAX_LIS_ELEMENTS } from '../types/visualization'
import type {
  AlignmentExecution,
  AlignmentStep,
  LISExecution,
  LISStep,
} from '../types/visualization'

/** Os eventos são incrementais; o tempo inclui o custo do observador, nunca o da reprodução. */
export function recordAlignment(
  before: readonly CodeToken[],
  after: readonly CodeToken[],
  costs: AlignmentCosts,
): AlignmentExecution {
  const animated =
    (before.length + 1) * (after.length + 1) <= MAX_ALIGNMENT_STEPS
  const steps: AlignmentStep[] = []
  const start = performance.now()
  const result = sequenceAlignment(
    before,
    after,
    costs,
    tokensEqual,
    animated ? (step) => steps.push(step) : undefined,
  )
  return { result, steps, animated, duration: performance.now() - start }
}
export function recordLIS(values: readonly number[]): LISExecution {
  const animated = values.length <= MAX_LIS_ELEMENTS
  const steps: LISStep[] = []
  let comparisons = 0
  let updates = 0
  const start = performance.now()
  const result = longestIncreasingSubsequence(values, (step) => {
    if (animated) steps.push(step)
    if (step.type === 'compare') {
      comparisons++
      if (step.updated) updates++
    }
  })
  return {
    result,
    steps,
    animated,
    duration: performance.now() - start,
    comparisons,
    updates,
  }
}
