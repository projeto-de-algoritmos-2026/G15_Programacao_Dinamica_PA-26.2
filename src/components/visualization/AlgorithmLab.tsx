import './lab.css'
import { useState } from 'react'
import type { AnalysisResult } from '../../types'
import { SequenceAlignmentLab } from './SequenceAlignmentLab'
import { LISLab } from './LISLab'
export function AlgorithmLab({ result }: { result: AnalysisResult | null }) {
  const [lab, setLab] = useState<'alignment' | 'lis'>('alignment')
  return (
    <div className="algorithm-lab">
      <div className="section-heading">
        <div>
          <span className="eyebrow">ALGORITHM LAB</span>
          <h3>Explore a programação dinâmica</h3>
        </div>
        <div className="lab-switch" role="group" aria-label="Laboratório">
          <button
            aria-pressed={lab === 'alignment'}
            onClick={() => setLab('alignment')}
          >
            Sequence Alignment Lab
          </button>
          <button aria-pressed={lab === 'lis'} onClick={() => setLab('lis')}>
            LIS Lab
          </button>
        </div>
      </div>
      {!result ? (
        <p className="empty-state">
          Execute uma análise para explorar os dados reais dos algoritmos.
        </p>
      ) : lab === 'alignment' ? (
        <SequenceAlignmentLab comparisons={result.matched} />
      ) : (
        <LISLab result={result} />
      )}
    </div>
  )
}
