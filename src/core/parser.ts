import { parse } from 'acorn'
import type { FunctionDeclaration, Program, Token } from 'acorn'
import type { CodeToken, ParsedFunction, ParserOptions } from '../types'
import { rethrowSyntaxError } from './errors'
import { toCodeToken } from './tokenizer'

/** Validates the whole file; extracts only named top-level declarations. */
export function parseFunctions(source: string, options: ParserOptions = {}): ParsedFunction[] {
  const tokens: Token[] = []
  let program: Program
  try {
    program = parse(source, {
      ecmaVersion: 'latest',
      sourceType: options.sourceType ?? 'script',
      locations: true,
      onToken: tokens,
    })
  } catch (error) {
    rethrowSyntaxError(error, options.version)
  }

  const declarations: FunctionDeclaration[] = []
  for (const statement of program.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration'
      ? statement.declaration
      : statement
    if (declaration?.type === 'FunctionDeclaration' && declaration.id) declarations.push(declaration)
  }

  // The declarations and tokens are ordered and non-overlapping. Advance once
  // through all tokens instead of rescanning the entire file per function.
  let cursor = 0
  return declarations.map((declaration, position) => {
    if (!declaration.loc) throw new Error('Function locations must be enabled in Acorn.')
    while (cursor < tokens.length && tokens[cursor].start < declaration.start) cursor++
    const functionTokens: CodeToken[] = []
    while (cursor < tokens.length && tokens[cursor].end <= declaration.end && tokens[cursor].type.label !== 'eof') {
      functionTokens.push(toCodeToken(tokens[cursor], source))
      cursor++
    }
    return {
      name: declaration.id.name,
      source: source.slice(declaration.start, declaration.end),
      start: declaration.start,
      end: declaration.end,
      startLine: declaration.loc.start.line,
      endLine: declaration.loc.end.line,
      tokens: functionTokens,
      position,
      relativePosition: declaration.start / source.length,
    }
  })
}
