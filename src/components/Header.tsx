import { Braces, GitFork } from 'lucide-react'
export function Header() {
  return (
    <header className="app-header">
      <a className="brand" href="#main">
        <Braces size={25} />
        <span>
          Code<span>Trace</span>
        </span>
      </a>
      <nav aria-label="Links do projeto">
        <a
          href="https://github.com/projeto-de-algoritmos-2026/G15_Programacao_Dinamica_PA-26.2"
          target="_blank"
          rel="noreferrer"
          aria-label="Repositório do projeto"
        >
          <GitFork size={17} />
          Código do projeto
        </a>
      </nav>
    </header>
  )
}
