import type { CodeToken } from '../types'

export function tokensEqual(left: CodeToken, right: CodeToken): boolean {
  return left.type === right.type && left.value === right.value
}
