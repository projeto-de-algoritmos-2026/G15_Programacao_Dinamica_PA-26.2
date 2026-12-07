import { longestIncreasingSubsequence } from '../algorithms/lis'
import {
  sequenceAlignment,
  resolveAlignmentCosts,
} from '../algorithms/sequenceAlignment'
import type {
  AnalysisOptions,
  AnalysisResult,
  FunctionComparison,
  FunctionMovement,
} from '../types'
import { matchFunctions } from './functionMatcher'
import { parseFunctions } from './parser'
import { tokensEqual } from './tokenComparison'
import { AnalysisLimitError } from './errors'

/**
 * Compara o conteúdo lexical e calcula uma explicação mínima de reorganização.
 * Não infere equivalência semântica nem o histórico de edições do desenvolvedor.
 * A análise é síncrona e independente do React e do código de apresentação.
 */
export function analyzeCode(
  beforeSource: string,
  afterSource: string,
  options: AnalysisOptions = {},
): AnalysisResult {
  const costs = resolveAlignmentCosts(options.costs)
  const limits = options.limits
  for (const value of Object.values(limits ?? {})) {
    if (value !== undefined && (!Number.isSafeInteger(value) || value < 0))
      throw new RangeError(
        'Analysis limits must be non-negative safe integers.',
      )
  }
  if (
    limits?.maxSourceLength !== undefined &&
    Math.max(beforeSource.length, afterSource.length) > limits.maxSourceLength
  ) {
    throw new AnalysisLimitError(
      `Limite de ${limits.maxSourceLength.toLocaleString('pt-BR')} caracteres por versão excedido. Reduza o código; nenhum conteúdo foi truncado.`,
    )
  }
  const beforeFunctions = parseFunctions(beforeSource, {
    sourceType: options.sourceType,
    version: 'before',
  })
  const afterFunctions = parseFunctions(afterSource, {
    sourceType: options.sourceType,
    version: 'after',
  })
  if (
    limits?.maxFunctions !== undefined &&
    beforeFunctions.length + afterFunctions.length > limits.maxFunctions
  ) {
    throw new AnalysisLimitError(
      `Limite de ${limits.maxFunctions} declarações somadas nas duas versões excedido.`,
    )
  }
  const matching = matchFunctions(beforeFunctions, afterFunctions)

  const cells = matching.matched.reduce(
    (sum, pair) =>
      sum + (pair.before.tokens.length + 1) * (pair.after.tokens.length + 1),
    0,
  )
  if (
    limits?.maxAlignmentCells !== undefined &&
    cells > limits.maxAlignmentCells
  ) {
    throw new AnalysisLimitError(
      `A análise exige ${cells.toLocaleString('pt-BR')} células de DP, acima do limite de ${limits.maxAlignmentCells.toLocaleString('pt-BR')}. Compare trechos menores.`,
    )
  }
  const beforeOrder = matching.matched.map((match) => match.name)
  const commonNames = new Set(beforeOrder)
  const afterOrder = afterFunctions
    .filter((fn) => commonNames.has(fn.name))
    .map((fn) => fn.name)
  const afterRanks = new Map(afterOrder.map((name, index) => [name, index]))
  const positions = beforeOrder.map((name) => {
    const rank = afterRanks.get(name)
    if (rank === undefined)
      throw new Error('Matched function missing from the after version.')
    return rank
  })
  const lis = longestIncreasingSubsequence(positions)
  const stationaryIndices = new Set(lis.indices)
  const stationary = lis.indices.map((index) => beforeOrder[index])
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
  const movedNames = new Set(movements.map((movement) => movement.name))
  const matched: FunctionComparison[] = matching.matched.map((match) => ({
    ...match,
    alignment: sequenceAlignment(
      match.before.tokens,
      match.after.tokens,
      costs,
      tokensEqual,
    ),
    // A igualdade dos tokens independe do modelo de custos. Um match caro, por exemplo,
    // poderia marcar entradas idênticas como modificadas ao preferir dois gaps.
    modified:
      match.before.tokens.length !== match.after.tokens.length ||
      match.before.tokens.some(
        (token, index) => !tokensEqual(token, match.after.tokens[index]),
      ),
    reordered: movedNames.has(match.name),
  }))

  return {
    beforeFunctions,
    afterFunctions,
    added: matching.added,
    removed: matching.removed,
    matched,
    order: {
      beforeOrder,
      afterOrder,
      positions,
      lis,
      stationary,
      movements,
      minimumMovements: beforeOrder.length - lis.length,
    },
    summary: {
      totalBefore: beforeFunctions.length,
      totalAfter: afterFunctions.length,
      added: matching.added.length,
      removed: matching.removed.length,
      matched: matched.length,
      modified: matched.filter((match) => match.modified).length,
      reordered: movements.length,
      unchanged: matched.filter((match) => !match.modified && !match.reordered)
        .length,
    },
  }
}
