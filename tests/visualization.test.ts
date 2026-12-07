import { describe, expect, it } from 'vitest'
import {
  sequenceAlignment,
  describeAlignmentCell,
} from '../src/algorithms/sequenceAlignment'
import { longestIncreasingSubsequence } from '../src/algorithms/lis'
import { recordAlignment, recordLIS } from '../src/algorithms/execution'
import { tokenize } from '../src/core/tokenizer'
import {
  MAX_ALIGNMENT_STEPS,
  MAX_LIS_ELEMENTS,
} from '../src/types/visualization'
import type { AlignmentStep, LISStep } from '../src/types/visualization'
import {
  moveFunction,
  sequenceForOrder,
  replayLIS,
  playbackPosition,
} from '../src/utils/visualization'
const defaults = { match: 0, mismatch: 3, gap: 2 }

describe('real Sequence Alignment execution events', () => {
  it('records origin, first column, first row, and interior row by row', () => {
    const steps: AlignmentStep[] = []
    const traced = sequenceAlignment(
      ['a', 'b'],
      ['a', 'c'],
      {},
      Object.is,
      (step) => steps.push(step),
    )
    expect(steps.map((step) => [step.i, step.j])).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [0, 2],
      [1, 1],
      [1, 2],
      [2, 1],
      [2, 2],
    ])
    expect(traced).toEqual(sequenceAlignment(['a', 'b'], ['a', 'c']))
    for (const step of steps)
      expect(step.value).toBe(traced.matrix[step.i][step.j])
    expect(steps[4]).toMatchObject({ kind: 'insertion-base', value: 4 })
    expect(steps[5]).toMatchObject({
      diagonal: 0,
      insertion: 4,
      deletion: 4,
      selected: 'match',
      ties: 1,
    })
  })
  it.each([
    { before: [], after: [] },
    { before: ['a'], after: [] },
    { before: [], after: ['a'] },
  ])('records boundary-only input $before / $after', ({ before, after }) => {
    const steps: AlignmentStep[] = []
    const result = sequenceAlignment(before, after, {}, Object.is, (step) =>
      steps.push(step),
    )
    expect(steps).toHaveLength((before.length + 1) * (after.length + 1))
    expect(steps.every((step) => step.kind !== 'cell')).toBe(true)
    expect(result.operations.reduce((cost, op) => cost + op.cost, 0)).toBe(
      result.totalCost,
    )
  })
  it('reports ties and keeps the original diagonal-first policy', () => {
    const steps: AlignmentStep[] = []
    const result = sequenceAlignment(
      ['a'],
      ['b'],
      { mismatch: 4 },
      Object.is,
      (step) => steps.push(step),
    )
    expect(steps.at(-1)).toMatchObject({
      ties: 3,
      selected: 'substitution',
      value: 4,
    })
    expect(result.operations[0].type).toBe('substitution')
  })
  it('inspection of final cells uses the same metadata as recorded events', () => {
    const before = ['a', 'b'],
      after = ['b', 'a']
    const steps: AlignmentStep[] = []
    const result = sequenceAlignment(before, after, {}, Object.is, (step) =>
      steps.push(step),
    )
    for (const step of steps)
      expect(
        describeAlignmentCell(
          step.i,
          step.j,
          result.matrix,
          result.costs,
          step.i > 0 && step.j > 0 && before[step.i - 1] === after[step.j - 1],
        ),
      ).toEqual(step)
  })
  it('uses returned path and operations to reconstruct from the last cell', () => {
    const result = sequenceAlignment(['a', 'b', 'c'], ['b', 'd', 'c'])
    const path = [...result.path].reverse()
    const operations = [...result.operations].reverse()
    expect(path[0]).toEqual({ row: 3, column: 3 })
    expect(path.at(-1)).toEqual({ row: 0, column: 0 })
    expect(operations.reduce((sum, op) => sum + op.cost, 0)).toBe(
      result.totalCost,
    )
    operations.forEach((op, index) => {
      expect(path[index].row - path[index + 1].row).toBe(
        op.type === 'insertion' ? 0 : 1,
      )
      expect(path[index].column - path[index + 1].column).toBe(
        op.type === 'deletion' ? 0 : 1,
      )
    })
  })
  it('cost changes reexecute the actual algorithm and change the optimum', () => {
    const before = tokenize('a'),
      after = tokenize('b')
    expect(recordAlignment(before, after, defaults).result.totalCost).toBe(3)
    const changed = recordAlignment(before, after, {
      match: 0,
      mismatch: 10,
      gap: 1,
    })
    expect(changed.result.totalCost).toBe(2)
    expect(changed.result.operations.map((op) => op.type)).toEqual([
      'insertion',
      'deletion',
    ])
    expect(changed.steps.at(-1)?.selected).toBe('deletion')
    expect(changed.duration).toBeGreaterThanOrEqual(0)
  })
  it('bounds detailed traces while retaining the whole final matrix', () => {
    const token = tokenize('a')[0]
    const enabled = recordAlignment(
      Array(49).fill(token),
      Array(49).fill(token),
      defaults,
    )
    expect(enabled.animated).toBe(true)
    expect(enabled.steps).toHaveLength(MAX_ALIGNMENT_STEPS)
    const disabled = recordAlignment(
      Array(50).fill(token),
      Array(49).fill(token),
      defaults,
    )
    expect(disabled.animated).toBe(false)
    expect(disabled.steps).toEqual([])
    expect(disabled.result.matrix).toHaveLength(51)
    expect(disabled.result.path.at(-1)).toEqual({ row: 50, column: 49 })
  })
  it('stores incremental scalar events rather than matrix snapshots', () => {
    const execution = recordAlignment(
      tokenize('a b'),
      tokenize('a c'),
      defaults,
    )
    for (const step of execution.steps)
      expect(Object.values(step).some(Array.isArray)).toBe(false)
  })
})

describe('real LIS execution and replay', () => {
  it.each(
    [
      [],
      [1],
      [1, 2, 3],
      [3, 2, 1],
      [2, 2, 2],
      [3, 1, 2, 5, 4],
      [2, 0, 1, 4, 3],
    ].map((values) => ({ values })),
  )(
    'replays all events for %j without changing the original result',
    ({ values }) => {
      const execution = recordLIS(values)
      expect(execution.result).toEqual(longestIncreasingSubsequence(values))
      const state = replayLIS(
        values.length,
        execution.steps,
        execution.steps.length,
      )
      expect(state.dp).toEqual(execution.result.dp)
      expect(state.predecessors).toEqual(execution.result.predecessors)
      expect(state.reconstructed).toEqual(execution.result.indices)
      expect(execution.comparisons).toBe(
        Math.max(0, (values.length * (values.length - 1)) / 2),
      )
      expect(execution.duration).toBeGreaterThanOrEqual(0)
      const comparisons = execution.steps.filter(
        (step) => step.type === 'compare',
      )
      let cursor = 0
      for (let i = 0; i < values.length; i++)
        for (let j = 0; j < i; j++)
          expect(comparisons[cursor++]).toMatchObject({ i, j })
      execution.steps.forEach((step, index) => {
        if (step.type !== 'compare') return
        const before = replayLIS(values.length, execution.steps, index)
        expect(step.previous).toBe(before.dp[step.i])
        expect(step.grows).toBe(values[step.j] < values[step.i])
        expect(step.candidate).toBe(before.dp[step.j] + 1)
        expect(step.updated).toBe(step.grows && step.candidate > step.previous)
        expect(step.predecessor).toBe(
          step.updated ? step.j : before.predecessors[step.i],
        )
      })
    },
  )
  it('records unsuccessful comparisons and deterministic predecessors for ties', () => {
    const execution = recordLIS([1, 1, 2])
    expect(
      execution.steps.filter(
        (step) => step.type === 'compare' && !step.updated,
      ),
    ).toHaveLength(2)
    expect(execution.result.predecessors).toEqual([-1, -1, 0])
    expect(execution.updates).toBe(1)
  })
  it('keeps recording optional and preserves exact empty contracts', () => {
    const events: LISStep[] = []
    expect(
      longestIncreasingSubsequence([], (step) => events.push(step)),
    ).toEqual(longestIncreasingSubsequence([]))
    expect(events).toEqual([{ type: 'initialize' }])
  })
  it('stops storing large traces but counts all actual comparisons and updates', () => {
    expect(
      recordLIS(Array.from({ length: MAX_LIS_ELEMENTS }, (_, i) => i)).animated,
    ).toBe(true)
    const execution = recordLIS(
      Array.from({ length: MAX_LIS_ELEMENTS + 1 }, (_, i) => i),
    )
    expect(execution.animated).toBe(false)
    expect(execution.steps).toEqual([])
    expect(execution.result.length).toBe(MAX_LIS_ELEMENTS + 1)
    expect(execution.comparisons).toBe(
      ((MAX_LIS_ELEMENTS + 1) * MAX_LIS_ELEMENTS) / 2,
    )
    expect(execution.updates).toBe(execution.comparisons)
  })
})

describe('experimental order and playback navigation', () => {
  it('preserves the exact engine orientation and also exposes the inverse permutation', () => {
    const before = ['a', 'b', 'c'],
      after = ['b', 'c', 'a']
    expect(sequenceForOrder(before, after, 'engine')).toEqual({
      names: before,
      values: [2, 0, 1],
    })
    expect(sequenceForOrder(before, after, 'new-order')).toEqual({
      names: after,
      values: [1, 2, 0],
    })
  })
  it('moves an experimental copy, preserves original input, and recomputes real LIS', () => {
    const before = Object.freeze(['a', 'b', 'c'])
    const after = moveFunction(before, 0, 1)
    expect(before).toEqual(['a', 'b', 'c'])
    expect(after).toEqual(['b', 'a', 'c'])
    expect(
      recordLIS(sequenceForOrder(before, after, 'engine').values).result.length,
    ).toBe(2)
    expect(moveFunction(before, 0, -1)).toEqual(before)
    expect(moveFunction(before, 2, 1)).toEqual(before)
  })
  it('handles empty orders and rejects ambiguous permutations', () => {
    expect(sequenceForOrder([], [], 'engine').values).toEqual([])
    expect(() => sequenceForOrder(['a'], ['b'], 'engine')).toThrow()
    expect(() => sequenceForOrder(['a', 'a'], ['a', 'a'], 'engine')).toThrow()
  })
  it('resets, advances, goes backwards and clamps at both endpoints', () => {
    expect(playbackPosition(8, 'reset', 10)).toBe(0)
    expect(playbackPosition(1, 'next', 10)).toBe(2)
    expect(playbackPosition(1, 'back', 10)).toBe(0)
    expect(playbackPosition(0, 'back', 10)).toBe(0)
    expect(playbackPosition(10, 'next', 10)).toBe(10)
    expect(playbackPosition(3, 'final', 10)).toBe(10)
    expect(playbackPosition(0, 'final', 0)).toBe(0)
  })
})
