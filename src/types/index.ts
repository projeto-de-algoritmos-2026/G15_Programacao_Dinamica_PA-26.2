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

/** Indices refer to the original input sequences; null denotes a gap. */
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
  /** Optimal path in forward order, including (0, 0) and (n, m). */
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
  /** -1 denotes an element without a predecessor. */
  predecessors: number[]
}

export interface ParserOptions {
  /** Script mode permits duplicate top-level declarations to be diagnosed by the matcher. */
  sourceType?: 'script' | 'module'
  version?: SourceVersion
}

export interface CodeToken {
  type: string
  /** Exact lexeme: identifiers, operators and literal spellings are preserved. */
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
  /** UTF-16 offsets in the complete file; end is exclusive. */
  start: number
  end: number
  /** Lines are 1-based; columns in tokens are 0-based. */
  startLine: number
  endLine: number
  tokens: CodeToken[]
  /** Zero-based ordinal among supported top-level function declarations. */
  position: number
  /** Start offset divided by file length. */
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
  /** Ordered by appearance in the before version. */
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
  /** For each name in beforeOrder, its rank in afterOrder. */
  positions: number[]
  lis: LISResult
  stationary: string[]
  /** One minimum set to move; entries are not a chronological edit script. */
  movements: FunctionMovement[]
  minimumMovements: number
}

export interface FunctionComparison extends FunctionMatch {
  alignment: AlignmentResult<CodeToken>
  modified: boolean
  /** Membership in the chosen minimum set of movements. */
  reordered: boolean
}

export interface AnalysisLimits {
  maxSourceLength?: number
  maxFunctions?: number
  maxAlignmentCells?: number
}

export interface AnalysisOptions {
  /** Optional resource limits checked before allocating DP matrices. */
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
