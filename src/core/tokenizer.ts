import { tokenizer } from 'acorn'
import type { Token } from 'acorn'
import type { CodeToken, ParserOptions } from '../types'
import { rethrowSyntaxError } from './errors'

/** Compartilhado pelo tokenizador independente e pela passagem única do parser Acorn. */
export function toCodeToken(token: Token, source: string): CodeToken {
  if (!token.loc) throw new Error('Token locations must be enabled in Acorn.')
  return {
    type: token.type.label,
    value: source.slice(token.start, token.end),
    start: token.start,
    end: token.end,
    startLine: token.loc.start.line,
    endLine: token.loc.end.line,
    startColumn: token.loc.start.column,
    endColumn: token.loc.end.column,
  }
}

/** Ignora espaços e comentários fora dos literais. Não valida a gramática. */
export function tokenize(
  source: string,
  options: ParserOptions = {},
): CodeToken[] {
  try {
    const lexer = tokenizer(source, {
      ecmaVersion: 'latest',
      sourceType: options.sourceType ?? 'script',
      locations: true,
    })
    const tokens: CodeToken[] = []
    for (
      let token = lexer.getToken();
      token.type.label !== 'eof';
      token = lexer.getToken()
    ) {
      tokens.push(toCodeToken(token, source))
    }
    return tokens
  } catch (error) {
    rethrowSyntaxError(error, options.version)
  }
}

export { tokensEqual } from './tokenComparison'
