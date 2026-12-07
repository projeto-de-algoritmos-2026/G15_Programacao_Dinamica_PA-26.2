import type { LISStep } from '../types/visualization'
export function replayLIS(
  length: number,
  steps: readonly LISStep[],
  count: number,
) {
  const dp = Array<number>(length).fill(1)
  const predecessors = Array<number>(length).fill(-1)
  const reconstructed: number[] = []
  let bestEnd = -1
  for (let index = 0; index < Math.min(count, steps.length); index++) {
    const step = steps[index]
    if (step.type === 'compare') {
      dp[step.i] = step.value
      predecessors[step.i] = step.predecessor
    } else if (step.type === 'endpoint') bestEnd = step.bestEnd
    else if (step.type === 'reconstruct') reconstructed.unshift(step.index)
  }
  return { dp, predecessors, reconstructed, bestEnd }
}
export function sequenceForOrder(
  before: readonly string[],
  after: readonly string[],
  orientation: 'engine' | 'new-order',
) {
  const reference = orientation === 'engine' ? after : before
  const names = orientation === 'engine' ? before : after
  const ranks = new Map(reference.map((name, index) => [name, index]))
  if (
    before.length !== after.length ||
    new Set(before).size !== before.length ||
    new Set(after).size !== after.length
  )
    throw new Error('Ordens devem conter nomes únicos correspondentes.')
  return {
    names: [...names],
    values: names.map((name) => {
      const value = ranks.get(name)
      if (value === undefined)
        throw new Error('Função sem correspondente na ordem experimental.')
      return value
    }),
  }
}
export function moveFunction(
  names: readonly string[],
  index: number,
  offset: -1 | 1,
): string[] {
  const result = [...names]
  const destination = index + offset
  if (destination >= 0 && destination < names.length)
    [result[index], result[destination]] = [result[destination], result[index]]
  return result
}
export function playbackPosition(
  current: number,
  action: 'next' | 'back' | 'reset' | 'final',
  total: number,
) {
  return action === 'reset'
    ? 0
    : action === 'final'
      ? total
      : Math.max(0, Math.min(total, current + (action === 'next' ? 1 : -1)))
}
