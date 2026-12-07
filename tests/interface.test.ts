import { describe, expect, it } from 'vitest'
import { analyzeCode } from '../src/core/analyzer'
import { AnalysisLimitError } from '../src/core/errors'
import { calculateMetrics } from '../src/utils/metrics'
import { MAX_FILE_BYTES, readJavaScriptFile } from '../src/utils/files'
import { mixedChanges } from '../src/examples/mixedChanges'
import { refactoring } from '../src/examples/refactoring'
import { reordering } from '../src/examples/reordering'

describe('interface integration and examples', () => {
  it('demonstrates internal changes and formatting-only preservation', () => {
    const result = analyzeCode(refactoring.before, refactoring.after)
    expect(result.summary).toMatchObject({
      modified: 1,
      reordered: 0,
      matched: 3,
    })
    expect(result.matched.find((fn) => fn.name === 'isInStock')?.modified).toBe(
      false,
    )
  })
  it('demonstrates reordering without changes to content', () => {
    const result = analyzeCode(reordering.before, reordering.after)
    expect(result.summary).toMatchObject({
      modified: 0,
      reordered: 1,
      matched: 4,
    })
    expect(calculateMetrics(result).similarity).toBe(100)
  })
  it('demonstrates every classification including simultaneous change and movement', () => {
    const result = analyzeCode(mixedChanges.before, mixedChanges.after)
    expect(result.summary).toEqual({
      totalBefore: 5,
      totalAfter: 5,
      added: 1,
      removed: 1,
      matched: 4,
      modified: 2,
      reordered: 1,
      unchanged: 2,
    })
    expect(
      result.matched.find((fn) => fn.name === 'calculateTotal'),
    ).toMatchObject({ modified: true, reordered: true })
    expect(calculateMetrics(result)).toMatchObject({ total: 6, preserved: 2 })
  })
  it('does not invent similarity when there are no corresponding tokens', () => {
    expect(
      calculateMetrics(analyzeCode('', 'function f() {}')).similarity,
    ).toBeNull()
  })
  it('computes similarity from matches divided by alignment columns', () => {
    const result = analyzeCode(
      'function f(){return 1;}',
      'function f(){return 2;}',
    )
    const metrics = calculateMetrics(result)
    expect(metrics.similarity).toBe((100 * metrics.matches) / metrics.columns)
    expect(metrics.similarity).toBeLessThan(100)
  })
})

describe('resource bounds before matrix allocation', () => {
  it('rejects oversized sources even if they contain no functions', () => {
    expect(() =>
      analyzeCode(' '.repeat(11), '', { limits: { maxSourceLength: 10 } }),
    ).toThrow(AnalysisLimitError)
  })
  it('accepts the exact character limit', () => {
    expect(() =>
      analyzeCode(' '.repeat(10), '', { limits: { maxSourceLength: 10 } }),
    ).not.toThrow()
  })
  it('counts functions in both versions', () => {
    expect(() =>
      analyzeCode('function f(){}', 'function f(){}', {
        limits: { maxFunctions: 1 },
      }),
    ).toThrow(AnalysisLimitError)
  })
  it('counts the sum of matrix cells including boundary rows and columns', () => {
    const code = 'function f() {}'
    const result = analyzeCode(code, code)
    const matrix = result.matched[0].alignment.matrix
    const cells = matrix.length * matrix[0].length
    expect(() =>
      analyzeCode(code, code, { limits: { maxAlignmentCells: cells - 1 } }),
    ).toThrow(AnalysisLimitError)
    expect(() =>
      analyzeCode(code, code, { limits: { maxAlignmentCells: cells } }),
    ).not.toThrow()
  })
  it.each([-1, 1.5, Infinity, NaN])('rejects invalid bounds (%s)', (value) => {
    expect(() =>
      analyzeCode('', '', { limits: { maxAlignmentCells: value } }),
    ).toThrow(RangeError)
  })
})

describe('JavaScript file import', () => {
  it('reads source without changing its content', async () => {
    const content = '// teste\nfunction f() { return 1; }'
    expect(await readJavaScriptFile(new File([content], 'original.js'))).toBe(
      content,
    )
  })
  it('accepts an uppercase extension and an empty file', async () => {
    expect(await readJavaScriptFile(new File([], 'TEST.JS'))).toBe('')
  })
  it('rejects unsupported extensions', async () => {
    await expect(
      readJavaScriptFile(new File(['function f(){}'], 'file.ts')),
    ).rejects.toThrow('extensão .js')
  })
  it('rejects an oversized file without truncating', async () => {
    await expect(
      readJavaScriptFile(new File(['x'.repeat(MAX_FILE_BYTES + 1)], 'file.js')),
    ).rejects.toThrow('100 KB')
  })
})
