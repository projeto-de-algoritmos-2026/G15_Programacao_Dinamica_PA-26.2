# Algoritmos de programação dinâmica

## Sequence Alignment

Implementação: `src/algorithms/sequenceAlignment.ts`, função `sequenceAlignment`.
Recebe duas sequências, custos opcionais e um comparador opcional (padrão:
`Object.is`). O comparador deve ser determinístico. O motor compara tipo e lexema
dos tokens, ignorando suas coordenadas no arquivo.

Para sequências A de comprimento n e B de comprimento m, `D[i][j]` é o menor custo
de alinhar os prefixos `A[0..i)` e `B[0..j)`.

```text
D[0][0] = 0
D[i][0] = i × gap
D[0][j] = j × gap

c(i,j) = match,    se A[i-1] e B[j-1] forem iguais
         mismatch, caso contrário

D[i][j] = min(
  D[i-1][j-1] + c(i,j),  // match ou substitution
  D[i-1][j]   + gap,     // deletion na versão anterior
  D[i][j-1]   + gap      // insertion na versão posterior
)
```

A matriz é preenchida bottom-up, por linhas. As bases resolvem alinhamentos com
um prefixo vazio. Cada solução de prefixo termina em uma das três transições;
minimizar entre soluções ótimas menores fornece o ótimo do prefixo atual.

O backtracking começa em `(n,m)`, visita os predecessores compatíveis com o custo
armazenado e termina em `(0,0)`. Em empate, prefere diagonal, depois deleção,
depois inserção. As operações e o caminho são invertidos ao final para apresentar
a transformação no sentido anterior → posterior. Não são enumerados todos os
alinhamentos ótimos.

Cada operação informa seu tipo, valores originais, índices nas sequências e custo
local. Gaps têm valor/índice `null` do lado ausente; os índices e o tipo permitem
distinguir um gap de um elemento cujo valor seja `null`. O resultado inclui
`totalCost`, custos utilizados, `matrix`, `path`, `operations`, `alignedBefore`
e `alignedAfter`. A matriz usa linhas da versão anterior e colunas da posterior;
o caminho inclui as duas extremidades.

Os custos padrão são `match = 0`, `mismatch = 3`, `gap = 2`. São aceitos custos
finitos não negativos, inclusive fracionários ou zero; valores inválidos e custo
total não finito causam `RangeError`. Se mismatch exceder dois gaps, a solução
pode preferir inserção e deleção a uma substituição.

O indicador `modified` do motor deriva da igualdade das sequências de tokens,
independentemente do modelo de custos. Assim, custos zero não ocultam alterações,
e custos de match elevados não geram falsas alterações em tokens idênticos.

Tempo e espaço: `O(nm)`; considerando entradas vazias, a expressão precisa é
`O((n+1)(m+1))`. Reconstrução: `O(n+m)`. Assume-se comparação de elementos `O(1)`;
o custo de comparar lexemas de comprimento variável é descrito em
`complexidade.md`.

## Longest Increasing Subsequence

Implementação: `src/algorithms/lis.ts`, função `longestIncreasingSubsequence`.
Recebe números finitos e encontra uma subsequência estritamente crescente.

```text
dp[i] = 1 + max({ dp[j] | 0 <= j < i e values[j] < values[i] } ∪ {0})
predecessors[i] = índice j escolhido, ou -1 quando a subsequência começa em i
```

Cada `dp[i]` inicia em 1. O laço externo percorre os finais i e o interno testa
todos os predecessores j. Uma solução terminada em i consiste em i isolado ou
numa solução terminada em j com valor menor; a recorrência examina todas essas
possibilidades.

O melhor final maximiza `dp[i]`. A reconstrução segue `predecessors` até `-1` e
inverte os índices. Empates mantêm o primeiro predecessor encontrado e o primeiro
final com o comprimento máximo. Valores iguais não estendem a subsequência.

O resultado inclui `length`, `elements`, `indices`, `dp` e `predecessors`.
Entrada vazia retorna comprimento zero e todos os vetores vazios. Valores não
finitos causam `RangeError`. A entrada não é modificada.

Tempo: `O(n²)`. Espaço: `O(n)`. Reconstrução: `O(n)`.

## Da LIS aos movimentos

O motor filtra ambas as versões para manter apenas funções correspondentes.
Percorrendo a ordem anterior, substitui cada nome por sua posição na ordem
posterior filtrada. Para `[a,b,c] → [b,c,a]`, obtém `[2,0,1]`. A LIS `[0,1]`
corresponde a `[b,c]`, que podem permanecer na ordem relativa atual. O complemento
`[a]` é um conjunto mínimo de funções a mover.

Para k correspondências, `minimumMovements = k - lis.length`. Uma movimentação
retira uma função e a reinsere em outro local, preservando a ordem das demais.
`movements` lista as funções selecionadas com posições em cada arquivo e posições
entre as correspondentes. Não fornece uma ordem de execução dessas operações.

## Instrumentação opcional (etapa 4)

`sequenceAlignment` aceita um quinto argumento `onStep`; o comparador continua
sendo o quarto. `longestIncreasingSubsequence` aceita `onStep` como segundo
argumento. Os resultados e as chamadas anteriores permanecem compatíveis.
Eventos são emitidos dentro dos laços reais, sem reproduzir a recorrência em React.
Sem callbacks, não são construídos registros de execução.

O alinhamento emite origem, primeira coluna, primeira linha e interior por linhas.
`describeAlignmentCell` inspeciona custos de uma célula já calculada e compartilha
os metadados com o callback; não reconstrói outro caminho. A visualização do
backtracking usa apenas `path` e `operations`, percorridos no sentido inverso.

A LIS emite inicialização, toda comparação (inclusive sem atualização), escolha
do melhor final por índice e cada índice visitado durante a reconstrução. O
vetor L e os predecessores podem ser recompostos aplicando as mudanças escalares.
A memória O(n) da LIS continua válida quando não se armazenam os eventos; a
visualização detalhada acrescenta O(n²) de memória para seu registro.

## Precisão numérica e revisão da etapa 5

As condições de contorno são acumuladas a partir da célula anterior, com a mesma
adição usada na recorrência e no backtracking. Matematicamente continuam sendo
`i × gap` e `j × gap`. Em IEEE 754, multiplicar `6 × 0.1` pode produzir valor
diferente de `5 × 0.1 + 0.1`; comparar essas duas formas no backtracking podia
impedir seu avanço. O uso consistente da adição corrige o caso sem tolerâncias
arbitrárias que mudariam a política de desempate. Valores fracionários continuam
sujeitos à representação numérica de JavaScript. Testes independentes usam uma
tolerância apenas para comparar somas calculadas em ordens distintas.

`resolveAlignmentCosts` compartilha a validação entre o algoritmo e o motor,
inclusive quando não há funções correspondentes. A LIS rejeita sequências com
posições ausentes em arrays esparsos, evitando elementos `undefined` na saída.
As recorrências, complexidades e desempates continuam os mesmos.
