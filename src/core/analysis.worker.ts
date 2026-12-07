import { analyzeCode } from './analyzer'
import {
  AnalysisLimitError,
  DuplicateFunctionNamesError,
  JavaScriptSyntaxError,
} from './errors'

self.onmessage = (
  event: MessageEvent<{
    before: string
    after: string
    sourceType: 'script' | 'module'
  }>,
) => {
  const start = performance.now()
  try {
    const result = analyzeCode(event.data.before, event.data.after, {
      sourceType: event.data.sourceType,
      limits: {
        maxSourceLength: 100_000,
        maxFunctions: 500,
        maxAlignmentCells: 2_000_000,
      },
    })
    self.postMessage({ result, duration: performance.now() - start })
  } catch (error) {
    let message = 'Não foi possível concluir a análise.'
    if (error instanceof JavaScriptSyntaxError) {
      message = `Erro de sintaxe na versão ${error.version === 'before' ? 'original' : 'modificada'}, linha ${error.line}, coluna ${error.column + 1}. ${error.cause instanceof Error ? error.cause.message : ''}`
    } else if (error instanceof DuplicateFunctionNamesError) {
      message = `Nomes duplicados impedem correspondências únicas: ${error.duplicates.map((item) => `${item.name} (${item.version === 'before' ? 'original' : 'modificada'})`).join(', ')}.`
    } else if (error instanceof AnalysisLimitError) message = error.message
    self.postMessage({ error: message })
  }
}
