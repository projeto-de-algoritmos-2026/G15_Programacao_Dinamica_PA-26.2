import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeftRight,
  Code2,
  LoaderCircle,
  Play,
  Trash2,
} from 'lucide-react'
import type { AnalysisResult } from './types'
import { Header } from './components/Header'
import { AnalysisPanel } from './components/AnalysisPanel'
import type { AnalysisTab } from './components/AnalysisPanel'
import { refactoring } from './examples/refactoring'
import { reordering } from './examples/reordering'
import { mixedChanges } from './examples/mixedChanges'
import { presentation } from './examples/presentation'
import './App.css'
const CodeEditor = lazy(() =>
  import('./components/CodeEditor').then((module) => ({
    default: module.CodeEditor,
  })),
)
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
  useEffect(() => {
    if (!run) return
    document.getElementById('analysis')?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: 'start',
    })
  }, [run])
  const stale =
    !!run &&
    (run.before !== before ||
      run.after !== after ||
      run.sourceType !== sourceType)
  function analyze(beforeCode = before, afterCode = after, mode = sourceType) {
    if (!beforeCode.trim() && !afterCode.trim()) return
    worker.current?.terminate()
    setError('')
    setRun(null)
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
            before: beforeCode,
            after: afterCode,
            sourceType: mode,
          })
          setTab('overview')
        } else setError(event.data.error ?? 'Falha na comparação.')
        setBusy(false)
        task.terminate()
        worker.current = null
      }
      task.onerror = () => {
        setError(
          'Não foi possível comparar. Recarregue a página e tente novamente.',
        )
        setBusy(false)
        task.terminate()
        worker.current = null
      }
      task.postMessage({
        before: beforeCode,
        after: afterCode,
        sourceType: mode,
      })
    } catch {
      setBusy(false)
      setError('Não foi possível iniciar a comparação neste navegador.')
    }
  }
  function loadExample(id = example, compareNow = false) {
    setEditorRevision((current) => current + 1)
    const selected = examples.find((item) => item.id === id) ?? presentation
    setBefore(selected.before)
    setAfter(selected.after)
    setBeforeName('pedido.original.js')
    setAfterName('pedido.modificado.js')
    setSourceType('script')
    setError('')
    setRun(null)
    if (compareNow) analyze(selected.before, selected.after, 'script')
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Ir para o conteúdo
      </a>
      <Header />
      <main id="main">
        <section className="workspace-heading">
          <div>
            <h1>Compare duas versões de código</h1>
            <p>Veja o que mudou nas funções do seu JavaScript.</p>
          </div>
          <button
            disabled={busy}
            onClick={() => loadExample('presentation', true)}
          >
            <Code2 size={17} />
            Testar com um exemplo
          </button>
        </section>
        <section aria-labelledby="input-title">
          <h2 id="input-title" className="step-title">
            <span>1</span>Adicione as versões
          </h2>
          <p className="step-help">
            Cole o código nos campos abaixo ou abra seus arquivos .js. Use
            funções declaradas com function nome().
          </p>
          <Suspense
            fallback={
              <div className="editor-loading">Carregando editores…</div>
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
        </section>
        <div className="comparison-actions">
          <div>
            <h2 className="step-title">
              <span>2</span>Compare as versões
            </h2>
            <p className="step-help" role="status" aria-live="polite">
              {busy
                ? 'Comparando suas funções…'
                : stale
                  ? 'O código mudou. Compare novamente para atualizar o resultado.'
                  : !before.trim() && !after.trim()
                    ? 'Adicione código para começar ou teste com um exemplo.'
                    : 'Tudo acontece no seu navegador. Seu código não é enviado.'}
            </p>
          </div>
          <button
            className="primary compare-button"
            disabled={busy || (!before.trim() && !after.trim())}
            onClick={() => analyze()}
          >
            {busy ? (
              <LoaderCircle className="spin" size={18} />
            ) : (
              <Play size={18} />
            )}
            {busy
              ? 'Comparando…'
              : stale
                ? 'Atualizar comparação'
                : 'Comparar versões'}
          </button>
        </div>
        <details className="options-details">
          <summary>Mais opções</summary>
          <div className="options-content">
            <label className="option-field" htmlFor="mode">
              Tipo de JavaScript
              <select
                id="mode"
                disabled={busy}
                value={sourceType}
                onChange={(event) =>
                  setSourceType(event.target.value as 'script' | 'module')
                }
              >
                <option value="script">Script .js</option>
                <option value="module">Módulo ES (import/export)</option>
              </select>
            </label>
            <div className="option-field">
              <label htmlFor="example">Outros exemplos</label>
              <div className="example-picker">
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
                <button disabled={busy} onClick={() => loadExample()}>
                  Carregar
                </button>
              </div>
            </div>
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
              Limpar tudo
            </button>
          </div>
          <p className="caption">
            Limites: 100 mil caracteres por versão, 500 funções no total e 2
            milhões de células de comparação.
          </p>
        </details>
        {error && (
          <div className="notice error" role="alert">
            <AlertCircle size={18} />
            <div>
              <strong>Não foi possível comparar</strong>
              <p>{error}</p>
            </div>
          </div>
        )}
        {run && !stale && !busy && (
          <AnalysisPanel
            key={`${run.before}\u0000${run.after}\u0000${run.sourceType}`}
            result={run.result}
            duration={run.duration}
            tab={tab}
            onTab={setTab}
          />
        )}
      </main>
      <footer className="app-footer">
        <span>CodeTrace · UnB / Projeto de Algoritmos</span>
        <span>Seu código fica no seu navegador.</span>
      </footer>
    </>
  )
}
