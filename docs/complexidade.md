# Complexidade e movimentos mínimos

## Algoritmos

| Etapa | Tempo | Espaço auxiliar/resultado |
| --- | --- | --- |
| Sequence Alignment, n e m elementos | `O((n+1)(m+1))` | `O((n+1)(m+1))` |
| Backtracking de alinhamento | `O(n+m)` | `O(n+m)` |
| LIS, k números | `O(k²)` | `O(k)` |
| Reconstrução da LIS | `O(k)` | `O(k)` |
| Agrupamento e correspondência, F funções | `O(F)` esperado | `O(F)` |
| Construção da sequência de posições | `O(F)` esperado | `O(F)` |

O alinhamento armazena a matriz inteira para a futura visualização; não utiliza
otimização de memória por duas linhas. O espaço da LIS inclui os vetores DP,
predecessores, índices e elementos reconstruídos.

Os custos acima assumem acesso a mapas e comparação de elementos em tempo
constante. Em particular, a API genérica de alinhamento exige comparador `O(1)`
para a garantia usual `O(nm)`. No motor, a comparação lexical usa strings de
tokens; para lexemas de comprimento máximo L, um limite conservador é `O(nmL)`.

O Acorn é responsável pelo custo de parsing. Após a AST e os tokens, a seleção
das declarações e a distribuição dos tokens são lineares nos nós do nível
superior e na quantidade de tokens. As declarações selecionadas não se sobrepõem,
permitindo um único cursor. O armazenamento inclui AST temporária, tokens e
trechos de código, proporcional ao tamanho da entrada em condições usuais.

## Motor completo

Para k funções correspondentes, com n_i e m_i tokens no par i, o trabalho de
programação dinâmica é:

```text
Tempo:  O(k² + Σ (n_i+1)(m_i+1))
Espaço: O(k  + Σ (n_i+1)(m_i+1))
```

Somam-se o custo do Acorn, as strings/tokens extraídos e o trabalho linear de
correspondência. A expressão assume comparação de tokens constante; com o limite
L para comprimento dos lexemas, o somatório temporal pode receber o fator L.
O resultado conserva as matrizes de todos os pares, portanto os espaços se somam.
Entradas vazias são tratadas sem acessar uma posição inexistente da LIS.

## Por que k − LIS é o mínimo

Considere somente os k nomes únicos presentes nas duas versões. Uma movimentação
consiste em retirar uma função e reinseri-la em outra posição; adições e remoções
são classificadas separadamente.

1. As funções que não forem movidas devem manter sua ordem relativa. Ao mapear
   cada nome para sua posição posterior, elas formam uma subsequência crescente.
   Logo, no máximo `LIS.length` funções podem permanecer sem movimento, e ao
   menos `k − LIS.length` precisam ser movidas.
2. Escolhendo uma LIS, é possível manter suas funções e reinserir todas as demais
   em torno delas, seguindo a ordem posterior. Isso usa um movimento para cada
   função fora da LIS, atingindo exatamente `k − LIS.length`.

O limite inferior é atingível, portanto a quantidade e o conjunto selecionado
são ótimos nesse modelo. O conjunto pode não ser único. Os testes verificam o
resultado contra subconjuntos enumerados independentemente para todas as 24
permutações de quatro funções, além de exemplos com adições e remoções.

Essa prova estabelece uma explicação mínima da reorganização entre duas
observações. Ela não revela quais edições históricas foram realizadas. Uma
função selecionada para mover pode até ter o mesmo índice absoluto nos dois
arquivos: o que importa é sua ordem relativa às funções mantidas.

## Limites práticos

Funções muito extensas podem esgotar memória por causa das matrizes quadráticas.
O motor é síncrono e aceita limites opcionais antes da alocação das matrizes.
A interface o executa em Web Worker e impõe limites de caracteres, funções e
células; não há truncamento silencioso. Não há análise semântica,
correspondência por similaridade, detecção de renomeação ou comparação de conteúdo
fora das declarações suportadas. Mudanças de ambiente e quebras de linha com
efeito na gramática podem alterar comportamento sem modificar os tokens usados
na comparação.
