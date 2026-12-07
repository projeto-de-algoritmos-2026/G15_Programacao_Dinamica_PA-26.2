import { describe, expect, it } from 'vitest'
import { analyzeCode } from '../src/core/analyzer'
import { DuplicateFunctionNamesError, JavaScriptSyntaxError } from '../src/core/errors'

const source = (names: readonly string[]) => names.map(name => `function ${name}() { return 1; }`).join('\n')

function permutations(names: string[]): string[][] {
  if (names.length === 0) return [[]]
  return names.flatMap((name, index) => permutations(names.filter((_, current) => current !== index)).map(rest => [name, ...rest]))
}

// Limite inferior independente: enumera todos os subconjuntos que poderiam permanecer na mesma ordem relativa.
function maximumStationary(before: string[], after: string[]): number {
  let maximum = 0
  for (let mask = 0; mask < 2 ** before.length; mask++) {
    const subset = before.filter((_, index) => (mask & (1 << index)) !== 0)
    if (subset.every((name, index) => index === 0 || after.indexOf(name) > after.indexOf(subset[index - 1]))) {
      maximum = Math.max(maximum, subset.length)
    }
  }
  return maximum
}

describe('analyzeCode', () => {
  it('consolidates two empty versions', () => {
    const result = analyzeCode('', '')
    expect(result.summary).toEqual({ totalBefore: 0, totalAfter: 0, added: 0, removed: 0, matched: 0, modified: 0, reordered: 0, unchanged: 0 })
    expect(result.order).toMatchObject({ positions: [], stationary: [], movements: [], minimumMovements: 0 })
    expect(result.matched).toEqual([])
  })

  it('detects identical functions', () => {
    const result = analyzeCode(source(['a', 'b']), source(['a', 'b']))
    expect(result.summary).toMatchObject({ matched: 2, modified: 0, reordered: 0, unchanged: 2 })
    expect(result.order.positions).toEqual([0, 1])
    expect(result.matched.every(match => match.alignment.totalCost === 0)).toBe(true)
  })

  it('ignores differences exclusively in formatting and comments', () => {
    const result = analyzeCode('function f(x){return x+1;}', '// cabeçalho\nfunction /* comentário */ f (x) {\n  return x + 1; // comentário\n}\n')
    expect(result.matched[0]).toMatchObject({ modified: false, reordered: false, alignment: { totalCost: 0 } })
    expect(result.matched[0].before.source).not.toBe(result.matched[0].after.source)
  })

  it.each([
    { before: 'function f() { return 1; }', after: 'function f() { return 2; }', operation: 'substitution' },
    { before: 'function f() { return 1; }', after: 'function f() { return 1 + 2; }', operation: 'insertion' },
    { before: 'function f() { return 1 + 2; }', after: 'function f() { return 1; }', operation: 'deletion' },
  ])('identifies internal $operation changes', ({ before, after, operation }) => {
    const result = analyzeCode(before, after)
    expect(result.matched[0].modified).toBe(true)
    expect(result.matched[0].alignment.operations.some(edit => edit.type === operation)).toBe(true)
    expect(result.summary).toMatchObject({ modified: 1, reordered: 0 })
  })

  it('finds one minimum movement for a rotation', () => {
    const result = analyzeCode(source(['a', 'b', 'c']), source(['b', 'c', 'a']))
    expect(result.order.positions).toEqual([2, 0, 1])
    expect(result.order.stationary).toEqual(['b', 'c'])
    expect(result.order.movements).toEqual([{ name: 'a', fromPosition: 0, toPosition: 2, fromMatchedPosition: 0, toMatchedPosition: 2 }])
    expect(result.order.minimumMovements).toBe(1)
    expect(result.matched.filter(match => match.reordered).map(match => match.name)).toEqual(['a'])
  })

  it('handles reversed order and deterministic LIS ties', () => {
    const result = analyzeCode(source(['a', 'b', 'c']), source(['c', 'b', 'a']))
    expect(result.order.minimumMovements).toBe(2)
    expect(result.order.stationary).toEqual(['a'])
    expect(result.order.movements.map(move => move.name)).toEqual(['b', 'c'])
    expect(result).toEqual(analyzeCode(source(['a', 'b', 'c']), source(['c', 'b', 'a'])))
  })

  it('does not count additions at the start, middle or end as movements', () => {
    const result = analyzeCode(source(['a', 'b']), source(['newStart', 'a', 'newMiddle', 'b', 'newEnd']))
    expect(result.added.map(fn => fn.name)).toEqual(['newStart', 'newMiddle', 'newEnd'])
    expect(result.order.positions).toEqual([0, 1])
    expect(result.order.movements).toEqual([])
    expect(result.summary).toMatchObject({ added: 3, reordered: 0, modified: 0 })
  })

  it('classifies removals without falsely marking the remaining functions as moved', () => {
    const result = analyzeCode(source(['a', 'b', 'c', 'd']), source(['b', 'd']))
    expect(result.removed.map(fn => fn.name)).toEqual(['a', 'c'])
    expect(result.summary).toMatchObject({ removed: 2, reordered: 0, matched: 2 })
  })

  it('allows a function to be modified and reordered simultaneously', () => {
    const result = analyzeCode(source(['a', 'b', 'c']), 'function b() { return 1; }\nfunction c() { return 1; }\nfunction a() { return 2; }')
    expect(result.matched.find(match => match.name === 'a')).toMatchObject({ modified: true, reordered: true, alignment: { totalCost: 3 } })
    expect(result.summary).toMatchObject({ modified: 1, reordered: 1, unchanged: 2 })
  })

  it('combines additions, removals, modifications and reordering', () => {
    const result = analyzeCode(source(['a', 'removed', 'b', 'c']), 'function added() {}\nfunction b() { return 1; }\nfunction c() { return 1; }\nfunction a() { return 9; }')
    expect(result.summary).toEqual({ totalBefore: 4, totalAfter: 4, added: 1, removed: 1, matched: 3, modified: 1, reordered: 1, unchanged: 2 })
    expect(result.order.positions).toEqual([2, 0, 1])
    expect(result.order.movements[0]).toMatchObject({ name: 'a', fromPosition: 0, toPosition: 3, toMatchedPosition: 2 })
  })

  it('handles exclusively added, exclusively removed, and entirely renamed functions', () => {
    expect(analyzeCode('', source(['a'])).summary).toMatchObject({ added: 1, reordered: 0 })
    expect(analyzeCode(source(['a']), '').summary).toMatchObject({ removed: 1, reordered: 0 })
    expect(analyzeCode(source(['a']), source(['b'])).summary).toMatchObject({ added: 1, removed: 1, matched: 0, reordered: 0 })
  })

  it('forwards custom costs but keeps modification detection independent of costs', () => {
    expect(analyzeCode('function f(){return 1;}', 'function f(){return 2;}', { costs: { mismatch: 1 } }).matched[0].alignment.totalCost).toBe(1)
    expect(analyzeCode(source(['a']), source(['a']), { costs: { match: 10, gap: 0 } }).matched[0].modified).toBe(false)
    expect(analyzeCode('function f(){return 1;}', 'function f(){return 2;}', { costs: { mismatch: 0 } }).matched[0].modified).toBe(true)
  })

  it('supports explicit module parsing', () => {
    const code = 'export function f() {}'
    expect(analyzeCode(code, code, { sourceType: 'module' }).summary.unchanged).toBe(1)
  })

  it.each([
    { before: 'function broken(', after: '', version: 'before' },
    { before: '', after: 'function broken(', version: 'after' },
  ])('reports syntax errors in the $version version', ({ before, after, version }) => {
    expect.assertions(2)
    try {
      analyzeCode(before, after)
    } catch (error) {
      expect(error).toBeInstanceOf(JavaScriptSyntaxError)
      expect(error).toMatchObject({ version })
    }
  })

  it('rejects duplicate function names explicitly', () => {
    expect(() => analyzeCode(source(['a', 'a']), source(['a']))).toThrow(DuplicateFunctionNamesError)
    expect(() => analyzeCode(source(['a']), source(['a', 'a']))).toThrow(DuplicateFunctionNamesError)
  })

  it('returns a minimum movement set for all permutations of four functions', () => {
    const before = ['a', 'b', 'c', 'd']
    for (const after of permutations(before)) {
      const result = analyzeCode(source(before), source(after))
      const maximum = maximumStationary(before, after)
      expect(result.order.minimumMovements).toBe(before.length - maximum)
      expect(result.order.movements).toHaveLength(before.length - maximum)
      const moved = new Set(result.order.movements.map(move => move.name))
      expect(before.filter(name => !moved.has(name))).toEqual(after.filter(name => !moved.has(name)))
      expect(result.order.stationary).toEqual(before.filter(name => !moved.has(name)))
      expect(result.summary.modified).toBe(0)
    }
  })
})
