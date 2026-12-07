import type {
  AlignmentOperation,
  AlignmentResult,
  CodeToken,
  LISResult,
} from './index'
export type EditType = AlignmentOperation<unknown>['type']
export interface AlignmentStep {
  i: number
  j: number
  value: number
  kind: 'origin' | 'deletion-base' | 'insertion-base' | 'cell'
  diagonal?: number
  deletion?: number
  insertion?: number
  diagonalCost?: number
  selected?: EditType
  ties?: number
}
export type LISStep =
  | { type: 'initialize' }
  | {
      type: 'compare'
      i: number
      j: number
      grows: boolean
      previous: number
      candidate: number
      updated: boolean
      value: number
      predecessor: number
    }
  | { type: 'endpoint'; i: number; bestEnd: number }
  | { type: 'reconstruct'; index: number }
export interface AlignmentExecution {
  result: AlignmentResult<CodeToken>
  steps: AlignmentStep[]
  duration: number
  animated: boolean
}
export interface LISExecution {
  result: LISResult
  steps: LISStep[]
  duration: number
  animated: boolean
  comparisons: number
  updates: number
}
export const MAX_ALIGNMENT_STEPS = 2500
export const MAX_LIS_ELEMENTS = 80
export const MATRIX_PAGE_SIZE = 16
export const LIST_PAGE_SIZE = 30
