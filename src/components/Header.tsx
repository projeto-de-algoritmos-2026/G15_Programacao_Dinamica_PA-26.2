import { Braces, GitFork, BookOpen } from 'lucide-react'
export function Header({ onAlgorithms }: { onAlgorithms: () => void }) {
  return (
    <header className="app-header">
      <a className="brand" href="#main">
        <Braces size={25} />
        <span>
          Code<span>Trace</span>
        </span>
        <small>v0.3.0</small>
      </a>
      <span className="course">
        UnB <span>/</span> Projeto de Algoritmos
      </span>
      <nav aria-label="Links do projeto">
        <button onClick={onAlgorithms}>
          <BookOpen size={16} /> Algoritmos
        </button>
        <a
          href="https://github.com/projeto-de-algoritmos-2026/G15_Programacao_Dinamica_PA-26.2"
          target="_blank"
          rel="noreferrer"
        >
          <GitFork size={17} /> Repositório
        </a>
      </nav>
    </header>
  )
}
