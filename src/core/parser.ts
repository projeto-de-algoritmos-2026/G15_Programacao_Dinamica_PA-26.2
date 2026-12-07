import { parse } from 'acorn'
import type { FunctionDeclaration, Program, Token } from 'acorn'
import type { CodeToken, ParsedFunction, ParserOptions } from '../types'
import { rethrowSyntaxError } from './errors'
import { toCodeToken } from './tokenizer'

/** Valida o arquivo inteiro e extrai somente declarações nomeadas no nível superior. */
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

  // As declarações e os tokens estão ordenados e não se sobrepõem. Percorre os
  // tokens uma única vez, sem examinar o arquivo inteiro novamente para cada função.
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
