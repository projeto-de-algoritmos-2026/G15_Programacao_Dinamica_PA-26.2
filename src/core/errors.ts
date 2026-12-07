import type { DuplicateFunctionName, SourceVersion } from '../types'

export class JavaScriptSyntaxError extends SyntaxError {
  readonly position: number
  readonly line: number
  readonly column: number
  readonly version: SourceVersion | undefined

  constructor(
    cause: SyntaxError,
    position: number,
    line: number,
    column: number,
    version?: SourceVersion,
  ) {
    super(
      `Invalid JavaScript${version ? ` (${version})` : ''}: ${cause.message}`,
      { cause },
    )
    this.name = 'JavaScriptSyntaxError'
    this.position = position
    this.line = line
    this.column = column
    this.version = version
  }
}

export class DuplicateFunctionNamesError extends Error {
  readonly duplicates: DuplicateFunctionName[]

  constructor(duplicates: DuplicateFunctionName[]) {
    super(
      `Ambiguous function names: ${duplicates.map((item) => `${item.name} (${item.version})`).join(', ')}`,
    )
    this.name = 'DuplicateFunctionNamesError'
    this.duplicates = duplicates
  }
}

/** Os diagnósticos de sintaxe do Acorn incluem pos e loc; falhas inesperadas são preservadas. */
export function rethrowSyntaxError(
  error: unknown,
  version?: SourceVersion,
): never {
  if (
    error instanceof SyntaxError &&
    'pos' in error &&
    typeof error.pos === 'number' &&
    'loc' in error &&
    typeof error.loc === 'object' &&
    error.loc !== null &&
    'line' in error.loc &&
    typeof error.loc.line === 'number' &&
    'column' in error.loc &&
    typeof error.loc.column === 'number'
  ) {
    throw new JavaScriptSyntaxError(
      error,
      error.pos,
      error.loc.line,
      error.loc.column,
      version,
    )
  }
  throw error
}

export class AnalysisLimitError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AnalysisLimitError'
  }
}
