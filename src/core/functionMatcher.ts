import type { DuplicateFunctionName, FunctionMatchingResult, ParsedFunction, SourceVersion } from '../types'
import { DuplicateFunctionNamesError } from './errors'

function indexFunctions(functions: readonly ParsedFunction[], version: SourceVersion, duplicates: DuplicateFunctionName[]) {
  const groups = new Map<string, ParsedFunction[]>()
  for (const fn of functions) {
    const group = groups.get(fn.name)
    if (group) group.push(fn)
    else groups.set(fn.name, [fn])
  }
  for (const [name, group] of groups) {
    if (group.length > 1) duplicates.push({ name, version, functions: group })
  }
  return groups
}

/** Relaciona nomes exatos e únicos, distinguindo maiúsculas e minúsculas. Rejeita ambiguidades em qualquer arquivo. */
export function matchFunctions(before: readonly ParsedFunction[], after: readonly ParsedFunction[]): FunctionMatchingResult {
  const duplicates: DuplicateFunctionName[] = []
  const beforeByName = indexFunctions(before, 'before', duplicates)
  const afterByName = indexFunctions(after, 'after', duplicates)
  if (duplicates.length > 0) throw new DuplicateFunctionNamesError(duplicates)

  const result: FunctionMatchingResult = { added: [], removed: [], matched: [] }
  for (const fn of before) {
    const counterpart = afterByName.get(fn.name)?.[0]
    if (counterpart) result.matched.push({ name: fn.name, before: fn, after: counterpart })
    else result.removed.push(fn)
  }
  for (const fn of after) {
    if (!beforeByName.has(fn.name)) result.added.push(fn)
  }
  return result
}
