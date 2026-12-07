import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeftRight,
  CircleCheck,
  Code2,
  LoaderCircle,
  Play,
  Trash2,
} from 'lucide-react'
import type { AnalysisResult } from './types'
import { Header } from './components/Header'
const CodeEditor = lazy(() =>
  import('./components/CodeEditor').then((module) => ({
    default: module.CodeEditor,
  })),
)
import { AnalysisPanel } from './components/AnalysisPanel'
import type { AnalysisTab } from './components/AnalysisPanel'
import { refactoring } from './examples/refactoring'
import { reordering } from './examples/reordering'
import { mixedChanges } from './examples/mixedChanges'
import { presentation } from './examples/presentation'
import './App.css'
const examples = [presentation, mixedChanges, refactoring, reordering]
interface Run {
  result: AnalysisResult
  duration: number
  before: string
  after: string
  sourceType: 'script' | 'module'
}
export default function App() {
  const [before, setBefore] = useState('')
  const [after, setAfter] = useState('')
  const [beforeName, setBeforeName] = useState('')
  const [afterName, setAfterName] = useState('')
  const [example, setExample] = useState('presentation')
  const [sourceType, setSourceType] = useState<'script' | 'module'>('script')
  const [run, setRun] = useState<Run | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [editorRevision, setEditorRevision] = useState(0)
  const [tab, setTab] = useState<AnalysisTab>('overview')
  const worker = useRef<Worker | null>(null)
  useEffect(() => () => worker.current?.terminate(), [])
  const stale =
    !!run &&
    (run.before !== before ||
      run.after !== after ||
      run.sourceType !== sourceType)
  function analyze() {
    if (!before.trim() && !after.trim()) {
      setError('Insira código em pelo menos uma versão para analisar.')
      return
    }
    worker.current?.terminate()
    setError('')
    setBusy(true)
    try {
      const task = new Worker(
        new URL('./core/analysis.worker.ts', import.meta.url),
        { type: 'module' },
      )
      worker.current = task
      task.onmessage = (
        event: MessageEvent<{
          result?: AnalysisResult
          duration?: number
          error?: string
        }>,
      ) => {
        if (event.data.result) {
          setRun({
            result: event.data.result,
            duration: event.data.duration ?? 0,
            before,
            after,
            sourceType,
          })
          setTab('overview')
        } else {
          setRun(null)
          setError(event.data.error ?? 'Falha na análise.')
        }
        setBusy(false)
        task.terminate()
        worker.current = null
      }
      task.onerror = () => {
        setError(
          'Não foi possível executar o processamento local. Recarregue a página e tente novamente.',
        )
        setRun(null)
        setBusy(false)
        task.terminate()
        worker.current = null
      }
      task.postMessage({ before, after, sourceType })
    } catch {
      setRun(null)
      setBusy(false)
      setError('Não foi possível iniciar o processamento neste navegador.')
    }
  }
  function loadExample() {
    setEditorRevision((current) => current + 1)
    const selected =
      examples.find((item) => item.id === example) ?? mixedChanges
    setBefore(selected.before)
    setAfter(selected.after)
    setBeforeName('pedido.original.js')
    setAfterName('pedido.modificado.js')
    setSourceType('script')
    setError('')
    setRun(null)
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Ir para o conteúdo
      </a>
      <Header
        onAlgorithms={() => {
          setTab('algorithms')
          document
            .getElementById('analysis')
            ?.scrollIntoView({ behavior: 'smooth' })
        }}
      />
      <main id="main">
        <section className="workspace-heading">
          <div>
            <div className="eyebrow">REVISÃO DE CÓDIGO / JAVASCRIPT</div>
            <h1>Entenda a evolução do seu código.</h1>
            <p>
              Compare o conteúdo. Reconheça a reorganização. Explore o que
              mudou.
            </p>
          </div>
          <div className="local-label">
            <span />
            Processamento 100% local
          </div>
        </section>
        <div
          className="toolbar"
          role="group"
          aria-label="Ferramentas de comparação"
        >
          <button className="primary" disabled={busy} onClick={analyze}>
            {busy ? (
              <LoaderCircle className="spin" size={16} />
            ) : (
              <Play size={16} />
            )}
            {busy ? 'Analisando…' : 'Analisar código'}
          </button>
          <div className="example-picker">
            <label className="sr-only" htmlFor="example">
              Exemplo demonstrativo
            </label>
            <select
              id="example"
              value={example}
              disabled={busy}
              onChange={(event) => setExample(event.target.value)}
            >
              {examples.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <button disabled={busy} onClick={loadExample}>
              <Code2 size={16} />
              Carregar exemplo
            </button>
          </div>
          <div className="toolbar-end">
            <label className="sr-only" htmlFor="mode">
              Modo de parsing
            </label>
            <select
              id="mode"
              disabled={busy}
              value={sourceType}
              onChange={(event) =>
                setSourceType(event.target.value as 'script' | 'module')
              }
            >
              <option value="script">Script .js</option>
              <option value="module">Módulo ES</option>
            </select>
            <button
              disabled={busy}
              onClick={() => {
                setEditorRevision((current) => current + 1)
                setBefore(after)
                setAfter(before)
                setBeforeName(afterName)
                setAfterName(beforeName)
                setError('')
              }}
            >
              <ArrowLeftRight size={16} />
              Inverter versões
            </button>
            <button
              disabled={busy}
              onClick={() => {
                setEditorRevision((current) => current + 1)
                setBefore('')
                setAfter('')
                setBeforeName('')
                setAfterName('')
                setRun(null)
                setError('')
              }}
            >
              <Trash2 size={16} />
              Limpar
            </button>
          </div>
        </div>
        <Suspense
          fallback={
            <div className="editor-loading">Carregando editores locais…</div>
          }
        >
          <div className="editors">
            <CodeEditor
              version="original"
              value={before}
              filename={beforeName}
              busy={busy}
              revision={editorRevision}
              onError={setError}
              onChange={setBefore}
              onImport={(value, name) => {
                setBefore(value)
                setBeforeName(name)
              }}
            />
            <CodeEditor
              version="modificada"
              value={after}
              filename={afterName}
              busy={busy}
              revision={editorRevision}
              onError={setError}
              onChange={setAfter}
              onImport={(value, name) => {
                setAfter(value)
                setAfterName(name)
              }}
            />
          </div>
        </Suspense>
        <div className="status-bar" role="status" aria-live="polite">
          <span>
            {busy ? (
              <>
                <LoaderCircle size={14} className="spin" />
                Analisando com programação dinâmica…
              </>
            ) : error ? (
              <>
                <AlertCircle size={14} />
                Análise indisponível
              </>
            ) : stale ? (
              <>
                <AlertCircle size={14} />
                Código alterado · execute uma nova análise
              </>
            ) : run ? (
              <>
                <CircleCheck size={14} />
                Análise concluída
              </>
            ) : (
              <>Insira código ou carregue um exemplo para começar</>
            )}
          </span>
          <span>
            Limites: 100 mil caracteres/versão · 500 funções somadas · 2 milhões
            de células
          </span>
        </div>
        {error && (
          <div className="notice error" role="alert">
            <AlertCircle size={18} />
            <div>
              <strong>Revise os dados de entrada</strong>
              <p>{error}</p>
            </div>
          </div>
        )}
        {stale && (
          <div className="notice warning" role="status">
            <AlertCircle size={18} />
            <div>
              <strong>Resultados da análise anterior</strong>
              <p>
                O código ou modo de parsing mudou. Analise novamente para
                atualizar todas as métricas e resultados abaixo.
              </p>
            </div>
          </div>
        )}
        <AnalysisPanel
          key={
            run
              ? `${run.before}\u0000${run.after}\u0000${run.sourceType}`
              : 'empty'
          }
          result={run?.result ?? null}
          duration={run?.duration ?? 0}
          tab={tab}
          onTab={setTab}
        />
      </main>
      <footer className="app-footer">
        <span>
          CodeTrace <span>/</span> UnB · Projeto de Algoritmos
        </span>
        <span>Sequence Alignment + LIS · Sem envio de código</span>
      </footer>
    </>
  )
}
