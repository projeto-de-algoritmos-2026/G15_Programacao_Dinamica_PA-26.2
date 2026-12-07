import { readJavaScriptFile } from '../utils/files'
import { useId, useRef, useLayoutEffect } from 'react'
import Editor, { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor/editor/editor.api.js'
import 'monaco-editor/languages/definitions/javascript/register.js'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import { FileCode2, Upload } from 'lucide-react'

self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
loader.config({ monaco })
monaco.editor.defineTheme('codetrace', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '8B949E' },
    { token: 'keyword', foreground: 'FF7B72' },
    { token: 'string', foreground: 'A5D6FF' },
    { token: 'number', foreground: '79C0FF' },
  ],
  colors: {
    'editor.background': '#0D1117',
    'editor.foreground': '#E6EDF3',
    'editorLineNumber.foreground': '#6E7681',
    'editor.lineHighlightBackground': '#161B22',
    'editor.selectionBackground': '#264F78',
  },
})
interface Props {
  version: 'original' | 'modificada'
  value: string
  filename: string
  busy: boolean
  revision: number
  onError: (message: string) => void
  onChange: (value: string) => void
  onImport: (value: string, filename: string) => void
}
export function CodeEditor({
  version,
  value,
  filename,
  busy,
  revision,
  onError,
  onChange,
  onImport,
}: Props) {
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const importRevision = useRef({ cancelled: false, request: 0 })
  // Uma leitura antiga de arquivo não deve sobrescrever edições, exemplos, inversões ou limpezas mais recentes.
  useLayoutEffect(() => {
    const generation = { cancelled: false, request: 0 }
    importRevision.current = generation
    return () => {
      generation.cancelled = true
    }
  }, [value, filename, busy, revision])
  return (
    <section
      className="editor-panel"
      aria-label={`Editor da versão ${version}`}
    >
      <header className="editor-heading">
        <div>
          <span className={`version-mark ${version}`} />{' '}
          <strong>{version === 'original' ? 'Antes' : 'Depois'}</strong>
          <span className="file-label" title={filename}>
            <FileCode2 size={14} />{' '}
            {filename ||
              (version === 'original'
                ? 'Código original'
                : 'Código modificado')}
          </span>
        </div>
        <button
          className="upload-button"
          disabled={busy}
          onClick={() => input.current?.click()}
          aria-label={`Abrir .js da versão ${version}`}
          title={`Abrir .js da versão ${version}`}
        >
          <Upload size={15} />
          Abrir .js
        </button>
        <input
          ref={input}
          id={id}
          type="file"
          accept=".js,text/javascript"
          hidden
          onChange={async (event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file || busy) return
            const generation = importRevision.current
            const request = ++generation.request
            try {
              const text = await readJavaScriptFile(file)
              if (generation.cancelled || request !== generation.request) return
              onImport(text, file.name)
              onError('')
            } catch (cause) {
              if (generation.cancelled || request !== generation.request) return
              onError(
                cause instanceof Error
                  ? cause.message
                  : 'Falha ao ler arquivo.',
              )
            }
          }}
        />
      </header>
      <div className="editor-body">
        {!value && (
          <p className="editor-placeholder">
            {version === 'original'
              ? 'Cole aqui a versão anterior…'
              : 'Cole aqui a versão com as mudanças…'}
          </p>
        )}
        <Editor
          height="300px"
          language="javascript"
          theme="codetrace"
          value={value}
          onChange={(next) => {
            importRevision.current.request++
            onChange(next ?? '')
          }}
          loading={
            <div className="editor-loading">Carregando editor local…</div>
          }
          options={{
            ariaLabel: `Código da versão ${version}`,
            readOnly: busy,
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily:
              '"SFMono-Regular", Consolas, "Liberation Mono", monospace',
            lineHeight: 23,
            padding: { top: 16, bottom: 16 },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'off',
            renderLineHighlight: 'line',
            overviewRulerLanes: 0,
            folding: false,
          }}
        />
      </div>
      <footer className="editor-footer">
        <span>JavaScript</span>
        <span>
          {value.split(/\r\n|\r|\n/).length} linhas ·{' '}
          {value.length.toLocaleString('pt-BR')} caracteres
        </span>
      </footer>
    </section>
  )
}
