import { longestIncreasingSubsequence } from '../algorithms/lis'
import { sequenceAlignment } from '../algorithms/sequenceAlignment'
import type { AnalysisOptions, AnalysisResult, FunctionComparison, FunctionMovement } from '../types'
import { matchFunctions } from './functionMatcher'
import { parseFunctions } from './parser'
import { tokensEqual } from './tokenizer'

/**
 * Compares lexical content and computes one minimum reordering explanation.
 * Does not infer semantic equivalence or the developer's historical edits.
 * All analysis is synchronous and independent of React and presentation code.
 */
export function analyzeCode(beforeSource: string, afterSource: string, options: AnalysisOptions = {}): AnalysisResult {
  const beforeFunctions = parseFunctions(beforeSource, { sourceType: options.sourceType, version: 'before' })
  const afterFunctions = parseFunctions(afterSource, { sourceType: options.sourceType, version: 'after' })
  const matching = matchFunctions(beforeFunctions, afterFunctions)

  const beforeOrder = matching.matched.map(match => match.name)
  const commonNames = new Set(beforeOrder)
  const afterOrder = afterFunctions.filter(fn => commonNames.has(fn.name)).map(fn => fn.name)
  const afterRanks = new Map(afterOrder.map((name, index) => [name, index]))
  const positions = beforeOrder.map(name => {
    const rank = afterRanks.get(name)
    if (rank === undefined) throw new Error('Matched function missing from the after version.')
    return rank
  })
  const lis = longestIncreasingSubsequence(positions)
  const stationaryIndices = new Set(lis.indices)
  const stationary = lis.indices.map(index => beforeOrder[index])
  const movements: FunctionMovement[] = []
  for (let index = 0; index < matching.matched.length; index++) {
    if (!stationaryIndices.has(index)) {
      const match = matching.matched[index]
      movements.push({
        name: match.name,
        fromPosition: match.before.position,
        toPosition: match.after.position,
        fromMatchedPosition: index,
        toMatchedPosition: positions[index],
      })
    }
  }
  const movedNames = new Set(movements.map(movement => movement.name))
  const matched: FunctionComparison[] = matching.matched.map(match => ({
    ...match,
    alignment: sequenceAlignment(match.before.tokens, match.after.tokens, options.costs, tokensEqual),
    // Token equality is independent of the cost model. For example, a costly
    // match could otherwise label identical inputs as modified via two gaps.
    modified: match.before.tokens.length !== match.after.tokens.length
      || match.before.tokens.some((token, index) => !tokensEqual(token, match.after.tokens[index])),
    reordered: movedNames.has(match.name),
  }))

  return {
    beforeFunctions,
    afterFunctions,
    added: matching.added,
    removed: matching.removed,
    matched,
    order: { beforeOrder, afterOrder, positions, lis, stationary, movements, minimumMovements: beforeOrder.length - lis.length },
    summary: {
      totalBefore: beforeFunctions.length,
      totalAfter: afterFunctions.length,
      added: matching.added.length,
      removed: matching.removed.length,
      matched: matched.length,
      modified: matched.filter(match => match.modified).length,
      reordered: movements.length,
      unchanged: matched.filter(match => !match.modified && !match.reordered).length,
    },
  }
}
