export function RecurrencePanel({
  algorithm,
}: {
  algorithm: 'alignment' | 'lis'
}) {
  return (
    <details className="recurrence">
      <summary>Subproblemas, recorrência e complexidade</summary>
      {algorithm === 'alignment' ? (
        <>
          <h3>Sequence Alignment</h3>
          <p>
            D[i][j] é o custo mínimo de alinhar os prefixos de i tokens
            originais e j tokens modificados.
          </p>
          <pre>{`D[0][0] = 0; D[i][0] = i × gap; D[0][j] = j × gap
D[i][j] = min(D[i−1][j−1] + custo(match/mismatch),
              D[i−1][j] + gap, D[i][j−1] + gap)`}</pre>
          <p>
            Ordem real: origem, primeira coluna de cima para baixo, primeira
            linha da esquerda para a direita e interior por linhas. Backtracking
            parte de (n,m), preferindo diagonal, depois remoção e inserção em
            empates. No CodeTrace, explica alterações lexicais nas funções
            correspondentes.
          </p>
          <p>
            Tempo O(nm) e espaço O(nm), para n e m tokens (mais precisamente
            O((n+1)(m+1)), incluindo entradas vazias). O registro acrescenta
            O(nm) eventos incrementais, sem copiar a matriz a cada passo.
          </p>
        </>
      ) : (
        <>
          <h3>Longest Increasing Subsequence</h3>
          <p>
            L[i] é o comprimento da maior subsequência estritamente crescente
            terminada no índice i. Base: L[i] = 1 e predecessor[i] = −1.
          </p>
          <pre>{`L[i] = 1 + max({L[j] : j < i e valores[j] < valores[i]} ∪ {0})`}</pre>
          <p>
            Preenchimento por i crescente e, dentro dele, por j crescente.
            Atualiza apenas quando o candidato é maior. Empates mantêm o
            primeiro predecessor e o primeiro final ótimo. A reconstrução parte
            desse final e segue predecessores até −1. No CodeTrace, o
            complemento da LIS é um conjunto mínimo de funções a mover.
          </p>
          <p>
            Tempo O(n²) e espaço auxiliar O(n), onde n é a quantidade de
            correspondentes. Registro detalhado: O(n²) eventos adicionais; a
            reprodução recompõe vetores O(n) a partir desses eventos.
          </p>
        </>
      )}
      <p>
        Tempo da animação é uma escolha de apresentação e não uma medição da
        complexidade ou do tempo de processamento.
      </p>
    </details>
  )
}
