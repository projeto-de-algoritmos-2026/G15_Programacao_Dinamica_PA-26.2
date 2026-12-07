import { test, expect } from 'vitest'
import { writeFile, mkdir } from 'node:fs/promises'
import { cpus, platform, release, arch, totalmem } from 'node:os'
import { sequenceAlignment } from '../src/algorithms/sequenceAlignment'
import { longestIncreasingSubsequence } from '../src/algorithms/lis'

// Mede apenas chamadas aos algoritmos puros. Visualização, observadores, interface e asserções ficam fora do intervalo medido.
const SEED = 0xc0de2026
const WARMUPS = 5
const REPETITIONS = 21
function generator(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}
function measure(run: () => unknown) {
  for (let iteration = 0; iteration < WARMUPS; iteration++) run()
  const samples: number[] = []
  for (let iteration = 0; iteration < REPETITIONS; iteration++) {
    const start = performance.now()
    run()
    samples.push(performance.now() - start)
  }
  const sorted = [...samples].sort((a, b) => a - b)
  return {
    medianMs: sorted[Math.floor(sorted.length / 2)],
    minMs: sorted[0],
    maxMs: sorted.at(-1),
    samplesMs: samples,
  }
}
test('reproducible pure-algorithm benchmark', async () => {
  const random = generator(SEED)
  const results = []
  for (const size of [25, 50, 100, 200, 400]) {
    const before = Array.from({ length: size }, () => Math.floor(random() * 8))
    const after = Array.from({ length: size }, () => Math.floor(random() * 8))
    const measurement = measure(() => sequenceAlignment(before, after))
    results.push({
      algorithm: 'Sequence Alignment',
      size,
      states: (size + 1) ** 2,
      interiorStates: size ** 2,
      comparisons: size ** 2,
      ...measurement,
    })
  }
  for (const size of [10, 25, 50, 100, 200, 400]) {
    const values = Array.from({ length: size }, () =>
      Math.floor(random() * size),
    )
    const measurement = measure(() => longestIncreasingSubsequence(values))
    results.push({
      algorithm: 'LIS',
      size,
      states: size,
      interiorStates: null,
      comparisons: (size * (size - 1)) / 2,
      ...measurement,
    })
  }
  expect(
    results.every((row) => row.medianMs >= 0 && Number.isFinite(row.medianMs)),
  ).toBe(true)
  const report = {
    timestamp: new Date().toISOString(),
    seed: SEED,
    warmups: WARMUPS,
    repetitions: REPETITIONS,
    method:
      'Wall-clock performance.now around pure calls; fresh output allocation included; no callbacks or rendering. Counts are exact loop dimensions, not timed counters. Median of 21 samples after 5 warmups per size. No controlled GC or load isolation.',
    environment: {
      node: process.version,
      platform: platform(),
      release: release(),
      architecture: arch(),
      cpu: cpus()[0]?.model,
      logicalCPUs: cpus().length,
      memoryBytes: totalmem(),
    },
    results,
  }
  const directory =
    process.env.CODETRACE_BENCHMARK_OUTPUT ?? 'benchmarks/results'
  await mkdir(directory, { recursive: true })
  await writeFile(
    `${directory}/algorithms.json`,
    JSON.stringify(report, null, 2) + '\n',
  )
  const csv =
    [
      'algorithm,size,states,comparisons,median_ms,min_ms,max_ms',
      ...results.map((row) =>
        [
          row.algorithm,
          row.size,
          row.states,
          row.comparisons,
          row.medianMs,
          row.minMs,
          row.maxMs,
        ].join(','),
      ),
    ].join('\n') + '\n'
  await writeFile(`${directory}/algorithms.csv`, csv)
  console.table(
    results.map(({ algorithm, size, states, comparisons, medianMs }) => ({
      algorithm,
      size,
      states,
      comparisons,
      medianMs,
    })),
  )
})
