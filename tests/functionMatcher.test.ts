import { describe, expect, it } from 'vitest'
import { DuplicateFunctionNamesError } from '../src/core/errors'
import { matchFunctions } from '../src/core/functionMatcher'
import { parseFunctions } from '../src/core/parser'

const functions = (names: string[]) => parseFunctions(names.map(name => `function ${name}() {}`).join('\n'))

describe('matchFunctions', () => {
  it('handles empty versions', () => {
    expect(matchFunctions([], [])).toEqual({ added: [], removed: [], matched: [] })
  })

  it('classifies additions, removals and exact-name matches in file order', () => {
    const result = matchFunctions(functions(['a', 'b', 'c']), functions(['c', 'a', 'd']))
    expect(result.matched.map(match => match.name)).toEqual(['a', 'c'])
    expect(result.matched.map(match => match.after.position)).toEqual([1, 0])
    expect(result.added.map(fn => fn.name)).toEqual(['d'])
    expect(result.removed.map(fn => fn.name)).toEqual(['b'])
  })

  it('treats renames as addition and removal, and names are case-sensitive', () => {
    const result = matchFunctions(functions(['old', 'Foo']), functions(['newName', 'foo']))
    expect(result.matched).toEqual([])
    expect(result.added.map(fn => fn.name)).toEqual(['newName', 'foo'])
    expect(result.removed.map(fn => fn.name)).toEqual(['old', 'Foo'])
  })

  it.each([
    { before: ['a', 'a'], after: ['a'], version: 'before' },
    { before: ['a'], after: ['a', 'a'], version: 'after' },
    { before: ['a', 'a'], after: [], version: 'before' },
    { before: [], after: ['a', 'a'], version: 'after' },
  ])('rejects duplicated names in $version without creating ambiguous matches', ({ before, after, version }) => {
    expect.assertions(3)
    try {
      matchFunctions(functions(before), functions(after))
    } catch (error) {
      expect(error).toBeInstanceOf(DuplicateFunctionNamesError)
      if (!(error instanceof DuplicateFunctionNamesError)) throw error
      expect(error.duplicates[0]).toMatchObject({ name: 'a', version })
      expect(error.duplicates[0].functions.map(fn => fn.position)).toEqual([0, 1])
    }
  })

  it('reports all duplicates in both versions, including names that exist on only one side', () => {
    expect.assertions(2)
    try {
      matchFunctions(functions(['a', 'a', 'b', 'b']), functions(['c', 'c', 'a', 'a']))
    } catch (error) {
      expect(error).toBeInstanceOf(DuplicateFunctionNamesError)
      if (!(error instanceof DuplicateFunctionNamesError)) throw error
      expect(error.duplicates.map(item => [item.version, item.name])).toEqual([['before', 'a'], ['before', 'b'], ['after', 'c'], ['after', 'a']])
    }
  })

  it('safely handles names inherited by ordinary JavaScript objects', () => {
    const result = matchFunctions(functions(['constructor', '__proto__', 'toString']), functions(['toString', '__proto__', 'constructor']))
    expect(result.matched).toHaveLength(3)
    expect(result.added).toEqual([])
    expect(result.removed).toEqual([])
  })
})
