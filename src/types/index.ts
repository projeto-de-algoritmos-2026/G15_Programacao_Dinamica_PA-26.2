export type SourceVersion = 'before' | 'after'

export interface AlignmentCosts {
  match: number
  mismatch: number
  gap: number
}

export interface AlignmentPoint {
  row: number
  column: number
}

/** Os índices referem-se às sequências de entrada originais; null indica um gap. */
export type AlignmentOperation<T> =
  | {
      type: 'match' | 'substitution'
      beforeIndex: number
      afterIndex: number
      before: T
      after: T
      cost: number
    }
  | {
      type: 'deletion'
      beforeIndex: number
      afterIndex: null
      before: T
      after: null
      cost: number
    }
  | {
      type: 'insertion'
      beforeIndex: null
      afterIndex: number
      before: null
      after: T
      cost: number
    }

export interface AlignmentResult<T> {
  totalCost: number
  costs: AlignmentCosts
  matrix: number[][]
  /** Caminho ótimo na ordem de avanço, incluindo (0, 0) e (n, m). */
  path: AlignmentPoint[]
  operations: AlignmentOperation<T>[]
  alignedBefore: (T | null)[]
  alignedAfter: (T | null)[]
}

export interface LISResult {
  length: number
  elements: number[]
  indices: number[]
  dp: number[]
  /** -1 indica um elemento sem predecessor. */
  predecessors: number[]
}

export interface ParserOptions {
  /** O modo script permite que a correspondência de funções diagnostique declarações duplicadas no nível superior. */
  sourceType?: 'script' | 'module'
  version?: SourceVersion
}

export interface CodeToken {
  type: string
  /** Lexema exato: preserva identificadores, operadores e a grafia dos literais. */
  value: string
  start: number
  end: number
  startLine: number
  endLine: number
  startColumn: number
  endColumn: number
}

export interface ParsedFunction {
  name: string
  source: string
  /** Deslocamentos UTF-16 no arquivo completo; o fim é exclusivo. */
  start: number
  end: number
  /** As linhas começam em 1; as colunas dos tokens começam em 0. */
  startLine: number
  endLine: number
  tokens: CodeToken[]
  /** Índice a partir de zero entre as declarações de função suportadas no nível superior. */
  position: number
  /** Deslocamento inicial dividido pelo comprimento do arquivo. */
  relativePosition: number
}

export interface FunctionMatch {
  name: string
  before: ParsedFunction
  after: ParsedFunction
}

export interface FunctionMatchingResult {
  added: ParsedFunction[]
  removed: ParsedFunction[]
  /** Ordenadas pela posição em que aparecem na versão original. */
  matched: FunctionMatch[]
}

export interface DuplicateFunctionName {
  name: string
  version: SourceVersion
  functions: ParsedFunction[]
}

export interface FunctionMovement {
  name: string
  fromPosition: number
  toPosition: number
  fromMatchedPosition: number
  toMatchedPosition: number
}

export interface FunctionOrderAnalysis {
  beforeOrder: string[]
  afterOrder: string[]
  /** Para cada nome em beforeOrder, sua posição em afterOrder. */
  positions: number[]
  lis: LISResult
  stationary: string[]
  /** Um conjunto mínimo de funções a mover; os registros não descrevem uma sequência cronológica de edições. */
  movements: FunctionMovement[]
  minimumMovements: number
}

export interface FunctionComparison extends FunctionMatch {
  alignment: AlignmentResult<CodeToken>
  modified: boolean
  /** Indica se a função pertence ao conjunto mínimo de movimentos escolhido. */
  reordered: boolean
}

export interface AnalysisLimits {
  maxSourceLength?: number
  maxFunctions?: number
  maxAlignmentCells?: number
}

export interface AnalysisOptions {
  /** Limites opcionais de recursos, verificados antes de alocar as matrizes de programação dinâmica. */
  limits?: AnalysisLimits
  costs?: Partial<AlignmentCosts>
  sourceType?: 'script' | 'module'
}

export interface AnalysisResult {
  beforeFunctions: ParsedFunction[]
  afterFunctions: ParsedFunction[]
  added: ParsedFunction[]
  removed: ParsedFunction[]
  matched: FunctionComparison[]
  order: FunctionOrderAnalysis
  summary: {
    totalBefore: number
    totalAfter: number
    added: number
    removed: number
    matched: number
    modified: number
    reordered: number
    unchanged: number
  }
}
