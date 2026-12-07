import { describe, expect, it } from 'vitest'
import { sequenceAlignment } from '../src/algorithms/sequenceAlignment'
import { longestIncreasingSubsequence } from '../src/algorithms/lis'
import { analyzeCode } from '../src/core/analyzer'
import { parseFunctions } from '../src/core/parser'
import { tokenize } from '../src/core/tokenizer'
import { calculateMetrics } from '../src/utils/metrics'
import { presentation } from '../src/examples/presentation'
import {
  AnalysisLimitError,
  DuplicateFunctionNamesError,
} from '../src/core/errors'
import type { AlignmentCosts, AlignmentResult } from '../src/types'

// Geradores determinísticos e referências exaustivas exclusivos dos testes, independentes da programação dinâmica.
function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}
function bruteAlignment(
  a: readonly string[],
  b: readonly string[],
  costs: AlignmentCosts,
): number {
  let best = Infinity
  function visit(i: number, j: number, cost: number) {
    if (cost >= best) return
    if (i === a.length && j === b.length) {
      best = cost
      return
    }
    if (i < a.length && j < b.length)
      visit(i + 1, j + 1, cost + (a[i] === b[j] ? costs.match : costs.mismatch))
    if (i < a.length) visit(i + 1, j, cost + costs.gap)
    if (j < b.length) visit(i, j + 1, cost + costs.gap)
  }
  visit(0, 0, 0)
  return best
}
function verifyAlignment(
  a: readonly string[],
  b: readonly string[],
  result: AlignmentResult<string>,
) {
  let i = 0,
    j = 0,
    cost = 0
  const rebuiltA: string[] = [],
    rebuiltB: string[] = []
  expect(result.path[0]).toEqual({ row: 0, column: 0 })
  result.operations.forEach((op, index) => {
    expect(result.path[index]).toEqual({ row: i, column: j })
    if (op.beforeIndex !== null) {
      expect(op.beforeIndex).toBe(i)
      expect(i).toBeLessThan(a.length)
      expect(op.before).toBe(a[i++])
      rebuiltA.push(op.before)
    }
    if (op.afterIndex !== null) {
      expect(op.afterIndex).toBe(j)
      expect(j).toBeLessThan(b.length)
      expect(op.after).toBe(b[j++])
      rebuiltB.push(op.after)
    }
    if (op.type === 'match') expect(op.before).toBe(op.after)
    if (op.type === 'substitution') expect(op.before).not.toBe(op.after)
    cost += op.cost
    expect(result.path[index + 1]).toEqual({ row: i, column: j })
  })
  expect(rebuiltA).toEqual(a)
  expect(rebuiltB).toEqual(b)
  expect(result.path).toHaveLength(result.operations.length + 1)
  expect(result.path.at(-1)).toEqual({ row: a.length, column: b.length })
  expect(cost).toBeCloseTo(result.totalCost, 10)
  expect(result.totalCost).toBe(result.matrix[a.length][b.length])
}
function bruteLIS(values: readonly number[]) {
  let best = 0
  for (let mask = 0; mask < 2 ** values.length; mask++) {
    const selected = values.filter((_, index) => (mask & (1 << index)) !== 0)
    if (
      selected.every(
        (value, index) => index === 0 || selected[index - 1] < value,
      )
    )
      best = Math.max(best, selected.length)
  }
  return best
}
const source = (names: readonly number[]) =>
  names.map((name) => `function f${name}(){return ${name};}`).join('\n')

describe('alignment independent validation and regression coverage', () => {
  it.each(['0.1', '0.2', '0.3', '1.1'])(
    'terminates correctly with fractional gap %s on either empty side',
    (text) => {
      const gap = Number(text)
      for (let length = 1; length <= 24; length++)
        for (const [a, b] of [
          [Array<string>(length).fill('a'), []],
          [[], Array<string>(length).fill('a')],
        ]) {
          const result = sequenceAlignment(a, b, { gap })
          verifyAlignment(a, b, result)
          expect(result.totalCost).toBeCloseTo(length * gap, 10)
        }
    },
  )
  it.each([
    { a: ['a', 'b'], b: ['x', 'a', 'b'], type: 'insertion' },
    { a: ['a', 'b'], b: ['a', 'x', 'b'], type: 'insertion' },
    { a: ['a', 'b'], b: ['a', 'b', 'x'], type: 'insertion' },
    { a: ['x', 'a', 'b'], b: ['a', 'b'], type: 'deletion' },
    { a: ['a', 'x', 'b'], b: ['a', 'b'], type: 'deletion' },
    { a: ['a', 'b', 'x'], b: ['a', 'b'], type: 'deletion' },
    { a: ['a', 'b', 'c'], b: ['x', 'y', 'z'], type: 'substitution' },
    {
      a: ['a', 'a', 'b', 'a'],
      b: ['a', 'b', 'b', 'a', 'a'],
      type: 'insertion',
    },
  ])('reconstructs all six invariants for $a → $b', ({ a, b, type }) => {
    const result = sequenceAlignment(a, b)
    verifyAlignment(a, b, result)
    expect(result.operations.some((op) => op.type === type)).toBe(true)
    expect(result.totalCost).toBe(bruteAlignment(a, b, result.costs))
  })
  it('agrees with exhaustive path search for 180 seeded inputs and cost models', () => {
    const random = seeded(0xc0de2026)
    const alphabet = ['a', 'b', 'c']
    for (let test = 0; test < 180; test++) {
      const a = Array.from(
        { length: Math.floor(random() * 5) },
        () => alphabet[Math.floor(random() * 3)],
      )
      const b = Array.from(
        { length: Math.floor(random() * 5) },
        () => alphabet[Math.floor(random() * 3)],
      )
      const costs = {
        match: 0,
        mismatch: [0, 1, 3, 4, 7][test % 5],
        gap: [0, 0.1, 1, 2][test % 4],
      }
      const result = sequenceAlignment(a, b, costs)
      expect(result.totalCost).toBeCloseTo(bruteAlignment(a, b, costs), 10)
      verifyAlignment(a, b, result)
    }
  })
  it('distinguishes null and undefined input elements from gaps by indices', () => {
    const result = sequenceAlignment([null, undefined, 1], [undefined, 1])
    expect(
      result.operations
        .filter((op) => op.beforeIndex !== null)
        .map((op) => op.before),
    ).toEqual([null, undefined, 1])
    expect(
      result.operations
        .filter((op) => op.afterIndex !== null)
        .map((op) => op.after),
    ).toEqual([undefined, 1])
  })
  it('rejects invalid costs consistently even when no functions match', () => {
    for (const costs of [
      { match: -1 },
      { mismatch: NaN },
      { gap: Infinity },
      { gap: undefined },
    ]) {
      expect(() => sequenceAlignment([], [], costs)).toThrow(RangeError)
      expect(() => analyzeCode('', '', { costs })).toThrow(RangeError)
    }
  })
})

describe('LIS independent validation', () => {
  it('reconstructs the classroom example with optimum length four', () => {
    const result = longestIncreasingSubsequence([2, 3, 14, 5, 9, 8, 4])
    expect(result.length).toBe(4)
    expect(result.elements).toEqual([2, 3, 5, 9])
    expect(result.indices).toEqual([0, 1, 3, 4])
  })
  it('agrees with enumeration on 200 seeded inputs and has valid acyclic predecessors', () => {
    const random = seeded(0x1152026)
    for (let test = 0; test < 200; test++) {
      const values = Array.from(
        { length: Math.floor(random() * 9) },
        () => Math.floor(random() * 11) - 5,
      )
      const result = longestIncreasingSubsequence(values)
      expect(result.length).toBe(bruteLIS(values))
      expect(result.elements).toEqual(
        result.indices.map((index) => values[index]),
      )
      expect(result.elements).toHaveLength(result.length)
      result.indices.forEach((index, position) => {
        if (position > 0) {
          expect(index).toBeGreaterThan(result.indices[position - 1])
          expect(values[index]).toBeGreaterThan(result.elements[position - 1])
        }
      })
      result.predecessors.forEach((predecessor, index) => {
        expect(predecessor).toBeGreaterThanOrEqual(-1)
        expect(predecessor).toBeLessThan(index)
        if (predecessor >= 0) {
          expect(values[predecessor]).toBeLessThan(values[index])
          expect(result.dp[index]).toBe(result.dp[predecessor] + 1)
        }
        const visited = new Set<number>()
        let current = index
        while (current !== -1) {
          expect(visited.has(current)).toBe(false)
          visited.add(current)
          current = result.predecessors[current]
        }
        expect(visited.size).toBe(result.dp[index])
      })
    }
  })
  it('rejects holes in sparse sequences rather than reconstructing undefined elements', () => {
    expect(() => longestIncreasingSubsequence(Array<number>(3))).toThrow(
      RangeError,
    )
  })
  it('validates minimum moves with independent remove-and-reinsert BFS over all 120 permutations', () => {
    const initial = [0, 1, 2, 3, 4],
      queue = [initial]
    const distances = new Map([[initial.join(','), 0]])
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const order = queue[cursor],
        distance = distances.get(order.join(',')) ?? 0
      for (let from = 0; from < order.length; from++)
        for (let to = 0; to < order.length; to++) {
          const next = [...order]
          const [element] = next.splice(from, 1)
          next.splice(to, 0, element)
          const key = next.join(',')
          if (!distances.has(key)) {
            distances.set(key, distance + 1)
            queue.push(next)
          }
        }
    }
    expect(distances.size).toBe(120)
    for (const order of queue) {
      const result = analyzeCode(source(initial), source(order))
      expect(result.order.minimumMovements).toBe(distances.get(order.join(',')))
      const moved = new Set(result.order.movements.map((move) => move.name))
      expect(
        result.order.beforeOrder.filter((name) => !moved.has(name)),
      ).toEqual(result.order.afterOrder.filter((name) => !moved.has(name)))
      expect(result.summary.modified).toBe(0)
    }
  })
})

describe('parser, report and resource integration', () => {
  it('handles conditionals, loops, calls, async, braces in strings and template literals', () => {
    const code =
      'async function process(items) { for (const item of items) { if (item.ok) { await save(`key:${item.id}`); } } return "{done}"; }'
    const [fn] = parseFunctions(code)
    expect(fn.name).toBe('process')
    expect(fn.source).toBe(code)
    expect(fn.tokens.map((token) => token.value)).toContain('"{done}"')
    expect(fn.tokens.map((token) => token.value)).toContain('await')
    expect(analyzeCode(code, code).summary.unchanged).toBe(1)
  })
  it('preserves compound operators and literal values while ignoring trivia', () => {
    const a = 'function f(x){ x += 2; return x === 3 && x !== 4; }'
    const b =
      '// cabeçalho\nfunction f ( x ) { /* altera a formatação */ x += 2 ; return x === 3 && x !== 4 ; }'
    expect(analyzeCode(a, b).summary.modified).toBe(0)
    expect(tokenize(a).map((token) => token.value)).toEqual(
      expect.arrayContaining(['+=', '===', '&&', '!==']),
    )
    expect(analyzeCode(a, a.replace('+=', '-=')).summary.modified).toBe(1)
  })
  it('does not claim whole-file preservation for changes outside supported declarations', () => {
    const result = analyzeCode(
      'const tax=1;function f(){return tax;}',
      'const tax=9;function f(){return tax;}',
    )
    expect(result.matched[0].modified).toBe(false)
    expect(calculateMetrics(result).similarity).toBe(100)
    expect(result.beforeFunctions[0].source).toBe('function f(){return tax;}')
  })
  it('treats a rename strictly as removal and addition with no invented similarity', () => {
    const result = analyzeCode(
      'function oldName(){return 1;}',
      'function newName(){return 1;}',
    )
    expect(result.summary).toMatchObject({
      added: 1,
      removed: 1,
      matched: 0,
      reordered: 0,
    })
    expect(calculateMetrics(result).similarity).toBeNull()
  })
  it('rejects duplicate names without partial ambiguous results', () => {
    expect(() =>
      analyzeCode('function f(){} function f(){}', 'function f(){}'),
    ).toThrow(DuplicateFunctionNamesError)
  })
  it('parses untrusted source as text and never executes top-level statements or function bodies', () => {
    const code =
      'throw new Error("must not execute"); function danger(){ throw new Error("body must not execute"); }'
    expect(() => analyzeCode(code, code)).not.toThrow()
    expect(analyzeCode(code, code).matched[0].name).toBe('danger')
  })
  it('demonstration has a unique LIS, all categories and a matrix fitting a single block', () => {
    const result = analyzeCode(presentation.before, presentation.after)
    expect(result.summary).toEqual({
      totalBefore: 4,
      totalAfter: 4,
      added: 1,
      removed: 1,
      matched: 3,
      modified: 1,
      reordered: 1,
      unchanged: 2,
    })
    expect(result.order.positions).toEqual([2, 0, 1])
    expect(result.order.stationary).toEqual(['hasStock', 'label'])
    expect(result.matched.find((fn) => fn.name === 'subtotal')).toMatchObject({
      modified: true,
      reordered: true,
      alignment: { totalCost: 3 },
    })
    for (const fn of result.matched) {
      expect(fn.alignment.matrix.length).toBeLessThanOrEqual(16)
      expect(fn.alignment.matrix[0].length).toBeLessThanOrEqual(16)
    }
    const metrics = calculateMetrics(result)
    expect(metrics).toMatchObject({ total: 5, preserved: 2 })
    expect(Number.isFinite(metrics.similarity)).toBe(true)
  })
  it('checks total cell budget before emitting any alignment result', () => {
    const code = 'function f(){return 1;} function g(){return 2;}'
    const full = analyzeCode(code, code)
    const cells = full.matched.reduce(
      (total, fn) =>
        total + fn.alignment.matrix.length * fn.alignment.matrix[0].length,
      0,
    )
    expect(() =>
      analyzeCode(code, code, { limits: { maxAlignmentCells: cells - 1 } }),
    ).toThrow(AnalysisLimitError)
    expect(
      analyzeCode(code, code, { limits: { maxAlignmentCells: cells } }).summary
        .unchanged,
    ).toBe(2)
  })
})
