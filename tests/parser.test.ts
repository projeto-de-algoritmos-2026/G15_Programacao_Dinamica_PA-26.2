import { describe, expect, it } from 'vitest'
import { JavaScriptSyntaxError } from '../src/core/errors'
import { parseFunctions } from '../src/core/parser'
import { tokenize } from '../src/core/tokenizer'

const lexemes = (source: string) => tokenize(source).map(token => [token.type, token.value])

describe('parseFunctions', () => {
  it('handles empty files and files without supported declarations', () => {
    expect(parseFunctions('')).toEqual([])
    expect(parseFunctions('// sem declarações\nconst f = () => 1;')).toEqual([])
  })

  it('extracts exact source, exclusive offsets, line ranges, tokens and relative position', () => {
    const source = '// prefixo\nconst n = 1;\nfunction first(x) {\n  return x + n;\n}\n\nfunction second() {}\n'
    const [first, second] = parseFunctions(source)
    expect(first).toMatchObject({ name: 'first', position: 0, startLine: 3, endLine: 5 })
    expect(second).toMatchObject({ name: 'second', position: 1, startLine: 7, endLine: 7 })
    for (const fn of [first, second]) {
      expect(source.slice(fn.start, fn.end)).toBe(fn.source)
      expect(fn.relativePosition).toBe(fn.start / source.length)
      expect(fn.tokens[0].start).toBe(fn.start)
      expect(fn.tokens.at(-1)?.end).toBe(fn.end)
      for (const token of fn.tokens) expect(source.slice(token.start, token.end)).toBe(token.value)
    }
    expect(first.tokens[0]).toMatchObject({ type: 'function', value: 'function', startLine: 3, startColumn: 0, endColumn: 8 })
    expect(first.source).toBe('function first(x) {\n  return x + n;\n}')
  })

  it('includes nested code in its parent but extracts only top-level declarations', () => {
    const functions = parseFunctions('function outer() { function inner() {} }\n{ function blocked() {} }\nconst expr = function named() {};\nconst arrow = () => {};\nclass C { method() {} }')
    expect(functions.map(fn => fn.name)).toEqual(['outer'])
    expect(functions[0].tokens.map(token => token.value)).toContain('inner')
  })

  it('supports async and generator declarations', () => {
    expect(parseFunctions('async function load() {}\nfunction* generate() { yield 1; }').map(fn => fn.name)).toEqual(['load', 'generate'])
  })

  it('supports named exports in explicit module mode and skips anonymous default exports', () => {
    expect(parseFunctions('export function first() {}\nexport default function second() {}', { sourceType: 'module' }).map(fn => fn.name)).toEqual(['first', 'second'])
    expect(parseFunctions('export default function() {}', { sourceType: 'module' })).toEqual([])
  })

  it('preserves duplicate declarations so the matcher can report all occurrences', () => {
    expect(parseFunctions('function f() {}\nfunction f() {}').map(fn => fn.name)).toEqual(['f', 'f'])
  })

  it('handles CRLF line numbers and Unicode identifiers', () => {
    const source = '// cabeçalho\r\nfunction ação() {\r\n return "😀";\r\n}'
    expect(parseFunctions(source)[0]).toMatchObject({ name: 'ação', startLine: 2, endLine: 4, end: source.length })
  })

  it.each(['function broken( {', 'const = 1;', 'function f() {}\nlet x = ;', 'function f() { return "unterminated; }'])('rejects invalid JavaScript explicitly: %s', source => {
    expect(() => parseFunctions(source)).toThrow(JavaScriptSyntaxError)
  })

  it('provides syntax error position, line, column, version and original cause', () => {
    expect.assertions(6)
    try {
      parseFunctions('\nconst = 1;', { version: 'after' })
    } catch (error) {
      expect(error).toBeInstanceOf(JavaScriptSyntaxError)
      if (!(error instanceof JavaScriptSyntaxError)) throw error
      expect(error.position).toBe(7)
      expect(error.line).toBe(2)
      expect(error.column).toBe(6)
      expect(error.version).toBe('after')
      expect(error.cause).toBeInstanceOf(SyntaxError)
    }
  })
})

describe('tokenize', () => {
  it('ignores spaces, indentation, newlines and comments outside literals', () => {
    expect(lexemes('function f(x){return x+1;}')).toEqual(lexemes('// cabeçalho\nfunction /* nome */ f ( x ) {\n\treturn x /* valor */ + 1 ;\n}'))
    expect(tokenize(' // comentário\n/* apenas comentários */')).toEqual([])
  })

  it('preserves identifiers, exact operators and literal values', () => {
    for (const [left, right] of [['left', 'right'], ['a + b', 'a - b'], ['1', '2'], ['"a"', '"b"'], ['1n', '2n'], ['/a+/g', '/b+/i']]) {
      expect(lexemes(left)).not.toEqual(lexemes(right))
    }
  })

  it('preserves whitespace and comment-like text inside strings, regexps and templates', () => {
    expect(tokenize('"// text /* value */"')[0].value).toBe('"// text /* value */"')
    expect(lexemes('`a b`')).not.toEqual(lexemes('`ab`'))
    expect(lexemes('/a b/')).not.toEqual(lexemes('/ab/'))
    expect(lexemes('`value ${ x + 1 }`')).toEqual(lexemes('`value ${x+1}`'))
  })

  it('preserves literal spelling conservatively', () => {
    expect(lexemes('"x"')).not.toEqual(lexemes("'x'"))
    expect(lexemes('1')).not.toEqual(lexemes('1.0'))
  })

  it('reports lexical errors explicitly', () => {
    expect(() => tokenize('"unterminated')).toThrow(JavaScriptSyntaxError)
  })
})
