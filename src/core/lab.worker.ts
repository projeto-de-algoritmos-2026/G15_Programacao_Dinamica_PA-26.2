import { recordAlignment } from '../algorithms/execution'
import type { AlignmentCosts, CodeToken } from '../types'
self.onmessage = (
  event: MessageEvent<{
    before: CodeToken[]
    after: CodeToken[]
    costs: AlignmentCosts
  }>,
) => {
  try {
    const { before, after, costs } = event.data
    if ((before.length + 1) * (after.length + 1) > 2_000_000)
      throw new Error('Limite de 2 milhões de células excedido.')
    if (
      costs.match !== 0 ||
      !Number.isSafeInteger(costs.mismatch) ||
      !Number.isSafeInteger(costs.gap) ||
      costs.mismatch < 0 ||
      costs.gap < 0 ||
      costs.mismatch > 20 ||
      costs.gap > 20
    )
      throw new Error('Use custos entre 0 e 20, com match igual a zero.')
    self.postMessage({ execution: recordAlignment(before, after, costs) })
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : 'Falha no laboratório.',
    })
  }
}
