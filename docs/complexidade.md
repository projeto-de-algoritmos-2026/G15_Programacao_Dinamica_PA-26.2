# Análise de complexidade

## Notação

- S: soma dos tamanhos dos dois arquivos de código.
- F: soma das declarações de função suportadas nas duas versões.
- k: quantidade de funções correspondentes por nomes únicos.
- aᵣ e bᵣ: quantidades de tokens no par de funções r, para `1 ≤ r ≤ k`.
- n e m: comprimentos de uma única entrada do Sequence Alignment.
- ℓ: comprimento máximo de lexema considerado na comparação de tokens.

Quantidade de funções e quantidade de tokens são variáveis distintas. Uma função
pode ser muito grande mesmo quando k é pequeno. A aplicação inteira não tem um
único limite O(n²) que descreva adequadamente todos os estágios.

## Sequence Alignment

A implementação armazena `(n+1)(m+1)` células. A origem e as bordas contabilizam
`1+n+m`; o interior contabiliza `nm`. São feitas três consultas de predecessor por
célula interna, com número constante de operações aritméticas. Portanto:

- Tempo: O(nm), ou O((n+1)(m+1)) incluindo sequências vazias.
- Espaço: O(nm), com a mesma forma precisa para entradas vazias.
- Backtracking: no máximo n+m movimentos, tempo e espaço O(n+m).
- Operações, caminho e sequências alinhadas: O(n+m) adicionais.

Não se usa a variante de duas linhas: a matriz completa é parte do resultado e
alimenta o laboratório. Com entradas muito assimétricas, as bordas ainda precisam
ser armazenadas e retornadas. A comparação genérica precisa ser O(1) para a forma
usual O(nm). Ao comparar lexemas de strings, um limite conservador inclui ℓ,
resultando em O(nmℓ). A alocação das matrizes ocorre após a checagem de limites.

## Longest Increasing Subsequence

Para k posições, os laços fazem exatamente:

```text
0 + 1 + 2 + ... + (k−1) = k(k−1)/2 comparações
```

A inicialização dos vetores L/predecessores e a seleção dos finais são O(k).
A reconstrução visita no máximo k índices, seguindo predecessores estritamente
menores, e depois inverte o caminho. Tempo total O(k²), espaço auxiliar e de saída
O(k). Aumentos em L e atualizações de predecessor dependem dos dados; a quantidade
de comparações não depende da ordem dos valores. Entrada vazia retorna vetores vazios.

## Parser, tokenização e correspondência

O custo do parsing pertence ao Acorn. Sob as condições usuais de análise lexical
e sintática, o trabalho é proporcional ao tamanho S do código; particularidades
internas do parser e profundidade sintática também afetam o comportamento prático.
O CodeTrace não afirma uma garantia adicional sobre todas as entradas do Acorn.

Tokens com localização são coletados durante o parsing. Depois da AST, o parser
percorre declarações de nível superior e distribui tokens com um cursor crescente.
Declarações selecionadas não se sobrepõem; não há varredura completa do arquivo
para cada função. O custo adicional é linear nos nós desse nível e nos tokens.
AST temporária, tokens, localizações e trechos de fonte ocupam espaço proporcional
à entrada em condições usuais.

Correspondência agrupa funções em mapas por nome, detecta duplicatas e encontra
pares em O(F) esperado, com O(F) de memória. A sequência de posições também usa
mapas e O(F) esperado. Esses limites assumem operações de mapa e tratamento de
nomes em tempo constante; nomes/lexemas de tamanho variável acrescentam seu custo.

## Motor completo

Defina `M = Σᵣ (aᵣ+1)(bᵣ+1)`, a soma de células de todos os pares. Desconsiderando
fatores de comparação de strings, o trabalho é:

```text
Tempo:  custo do Acorn + O(F + k² + M)
Espaço: memória do parsing/tokens + O(F + k + M)
```

Com limite ℓ para os lexemas, o termo temporal de alinhamento pode ser escrito
O(Mℓ). As matrizes de todos os pares permanecem no resultado; por isso seus espaços
se somam. O caminho de cada alinhamento também é retornado e fica coberto pelo
limite com bordas. Objetos de função/tokens são reutilizados por referência quando
possível, sem transformar o algoritmo em comparação de componentes React.

O worker transfere os resultados ao React por structured clone. Esse passo tem
custo proporcional aos dados serializados e pode elevar o pico de memória. O
processamento em worker mantém a UI disponível, mas não elimina os custos quadráticos.

## Instrumentação e apresentação

Os algoritmos aceitam callbacks opcionais. Sem callbacks, não mantêm um histórico
por passo. Quando habilitado:

| Registro | Quantidade e espaço adicional |
| --- | --- |
| Células do alinhamento | O((n+1)(m+1)) eventos escalares |
| Comparações e finais da LIS | O(k²) eventos escalares |
| Reconstrução da LIS | O(k) eventos |

Nenhum evento contém uma cópia integral da matriz ou dos vetores. O replay da LIS
recompõe os vetores em O(eventos visitados + k) por quadro; o limite de animação
mantém esse custo limitado. O contador de comparações pode continuar ativo sem
armazenar eventos. Duração instrumentada inclui o custo de callbacks e registro;
velocidade da animação é uma escolha visual, não uma medição de desempenho.

Limites da interface:

- 100.000 caracteres por versão e 100.000 bytes por arquivo importado.
- 500 declarações somadas nas duas versões.
- 2.000.000 de células somadas entre funções correspondentes, antes da alocação.
- Registro animado até 2.500 células SA ou 80 elementos LIS.
- Renderização por páginas: 16×16 células, 30 índices, 20 funções por coluna e
  80 operações de diff, preservando acesso aos demais dados.

Entradas acima do limite de processamento são recusadas explicitamente. Entradas
acima apenas do limite de animação continuam mostrando o resultado final completo
por páginas. Uma matriz de até 16 linhas pode ser exibida sem rolagem vertical
interna; a rolagem horizontal continua disponível quando necessária.

## Por que k − LIS é o mínimo de movimentos

Considere k funções com identificadores únicos em ambas as versões. Uma
movimentação remove uma função de sua posição e a reinsere em outro local.

1. As funções não movidas conservam sua ordem relativa. Na sequência de posições
   posteriores lida em ordem original, elas formam uma subsequência crescente.
   No máximo L funções podem permanecer, onde L é o comprimento de uma LIS.
   Logo, qualquer explicação exige ao menos k−L funções movidas.
2. Escolha uma LIS e mantenha suas funções na ordem. Cada função restante pode ser
   reinserida uma vez no intervalo apropriado entre essas funções, seguindo a
   ordem posterior. Assim se alcança a ordem desejada com k−L movimentos.

O limite inferior é atingível; a quantidade é mínima nesse modelo. Adições e
remoções não participam da sequência. Uma função a mover pode até manter o mesmo
índice absoluto em dois arquivos: sua posição relativa é que importa. Várias LIS
podem ser ótimas; o desempate seleciona uma delas, sem revelar o histórico real.

A validação inclui as 24 permutações de quatro funções e uma busca independente
por remoção/reinserção nas 120 permutações de cinco funções. Isso complementa a
prova, sem substituí-la. Os [experimentos](experimentos.md) medem tempo de execução
em tamanhos finitos; não demonstram formalmente a complexidade assintótica.
