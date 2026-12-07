# CodeTrace

Núcleo de análise de evolução de funções JavaScript com **Sequence Alignment** e
**Longest Increasing Subsequence (LIS)**, implementados com programação dinâmica.
A interface da etapa 3 integra a análise em dois editores JavaScript locais, com
métricas, filtros, diff de tokens e visualização da ordem das funções.

## Executar

```sh
npm install
npm test
npm run build
npm run lint
```

`npm run test:watch` executa o Vitest em modo contínuo. O build também verifica os
tipos de `src/` e `tests/` com TypeScript estrito.

## Interface gráfica

Execute `npm run dev` e abra a URL local exibida no terminal. Os editores Monaco
permitem edição manual, colagem e importação `.js`. Selecione o cenário curto de apresentação ou um dos três exemplos anteriores
(refatoração, reordenação ou alterações combinadas), carregue e clique em
**Analisar código**. As abas permitem explorar funções, tokens, movimentos e
algoritmos. O seletor **Módulo ES** habilita parsing de `import`/`export`.

O processamento roda em Web Worker, sem enviar o código para serviços. O editor,
seu worker e a gramática JavaScript são empacotados localmente, sem CDN. Alterar
código, inverter versões ou trocar o modo de parsing sinaliza que os resultados
anteriores estão desatualizados.

Limites da interface: 100.000 caracteres por versão, 500 declarações somadas nas
duas versões e 2.000.000 de células somadas nas matrizes de correspondentes.
Arquivos importados têm limite adicional de 100.000 bytes. Entradas excedentes
são rejeitadas explicitamente, sem truncamento. O motor aceita limites opcionais
via `AnalysisOptions.limits`, preservando o comportamento anterior quando omitidos.

Similaridade lexical = matches / total de operações de alinhamento × 100,
agregada apenas entre correspondentes. Sem correspondências, exibe **—**.
Funções preservadas têm tokens iguais, mesmo quando reorganizadas. Total de
funções analisadas = correspondentes + adicionadas + removidas, contando cada
par correspondente uma vez. Duração mede o motor no worker, sem renderização.

## Usar o núcleo

```ts
import { analyzeCode } from './src/core/analyzer'

const before = `
function a() { return 1; }
function b() { return 1; }
function c() { return 1; }
`
const after = `
function b() { return 1; }
function c() { return 1; }
function a() { return 2; }
`

const result = analyzeCode(before, after)
// result.order.positions === [2, 0, 1]
// result.order.stationary === ['b', 'c']
// result.order.minimumMovements === 1
// A função a tem modified === true e reordered === true.
```

Custos padrão: match `0`, mismatch `3`, gap `2`. A opção `costs` aceita alterações
parciais: `analyzeCode(before, after, { costs: { mismatch: 4 } })`.
Para arquivos com `import`/`export`, utilize `{ sourceType: 'module' }`.
O modo padrão é `script`.

O resultado reúne as funções extraídas, adicionadas, removidas, correspondentes,
alinhamentos completos, ordem relativa, LIS, um conjunto mínimo de movimentos e
contagens. Os tipos públicos estão em `src/types/index.ts`.

## Escopo e limites

- Extrai declarações nomeadas de funções no nível superior, incluindo funções
  assíncronas e geradoras. Em modo módulo, inclui declarações exportadas nomeadas.
  Não extrai métodos, arrow functions, expressões de função ou funções aninhadas
  como unidades independentes.
- Compara tokens das declarações completas. Espaços, indentação e comentários
  fora de literais são ignorados; a grafia de identificadores, operadores e
  literais é preservada. Trocar aspas ou `1` por `1.0` conta como alteração lexical.
- Identifica correspondências por nome exato e único. Renomeações aparecem como
  remoção e adição. Nomes duplicados causam `DuplicateFunctionNamesError`, com
  todas as ocorrências e suas versões; não há resultado parcial ambíguo.
- Erros sintáticos em qualquer trecho do arquivo causam `JavaScriptSyntaxError`,
  com versão, offset, linha, coluna e erro original. Em modo módulo, redeclarações
  proibidas pelo JavaScript podem ser rejeitadas já pelo Acorn.
- Movimentos representam uma explicação mínima entre funções correspondentes.
  Adições e remoções não criam falsos movimentos por deslocamento de índices.
  Empates são determinísticos e podem admitir outras explicações igualmente
  ótimas. As posições de origem/destino não são passos de uma edição histórica.
- O núcleo não afirma equivalência semântica. Tokens iguais podem ter significado
  diferente por contexto, dependências externas ou quebras de linha relevantes
  à inserção automática de ponto e vírgula. Mudanças fora das funções suportadas
  e no prefixo `export` ficam fora da comparação de conteúdo.
- A matriz completa de alinhamento consome memória quadrática. A interface aplica
  limites e usa um worker; o motor continua síncrono e aceita limites opcionais.
  O pacote do Monaco é volumoso e é carregado em um chunk separado.

Os algoritmos não dependem de React, serviços externos ou IA para analisar código.
Não há autenticação, backend ou banco de dados.

## Documentação

- [Recorrências, reconstrução e desempates](docs/algoritmos.md)
- [Arquitetura, contratos e erros](docs/arquitetura.md)
- [Complexidade e prova dos movimentos mínimos](docs/complexidade.md)

## Algorithm Lab — etapa 4

Após analisar, abra **Algoritmos**. **Sequence Alignment Lab** permite selecionar
uma correspondente, reproduzir a inicialização e o preenchimento reais, inspecionar
os candidatos de cada célula e percorrer o caminho ótimo de trás para frente.
Os custos de mismatch/gap (inteiros de 0 a 20, match fixo em zero) são experimentais:
reexecutam o algoritmo no worker sem alterar as métricas da análise principal.

**LIS Lab** apresenta comparações, vetores L/predecessores e reconstrução com setas.
A orientação padrão é a mesma do motor; o seletor também permite estudar a nova
ordem convertida em posições originais. Os botões de reorganização trabalham com
uma cópia local. O grafo SVG permite selecionar correspondências e distingue
funções modificadas, mantidas na LIS, candidatas a movimento, adicionadas e removidas.

Os dois laboratórios oferecem iniciar/pausar/continuar, avanço/retrocesso,
reinício, resultado final, navegação para a reconstrução e velocidades de
1 s, 300 ms e 50 ms por evento. Trocas de aba/função/parâmetros encerram a execução
anterior e reiniciam os controles. Código e resultado principal são preservados.

Limites de animação: 2.500 células para alinhamento e 80 elementos para LIS.
Acima disso, a análise e os resultados finais continuam disponíveis. A matriz usa
blocos de 16 × 16, a tabela LIS páginas de 30 índices, o grafo 20 funções por coluna
e o diff 80 operações por página, sem descartar dados. Os tempos medem o algoritmo
com instrumentação, sem tempo de animação; execuções abaixo da resolução do relógio
podem registrar 0 ms.

Detalhes de contratos, eventos e custos de memória: [Visualização](docs/visualizacao.md).

## Revisão e validação — etapa 5

`npm test` executa 140 testes, incluindo referências independentes por força bruta,
casos com seed fixa e regressões de custos fracionários. O cenário inicial
**Apresentação · revisão de estoque** combina todas as classificações, uma matriz
13 × 13 e uma LIS única: `hasStock, label`. Carregue e analise sem editar o código.

`npm run benchmark` mede os algoritmos puros, com seed fixa, cinco aquecimentos e
21 repetições por tamanho. Os resultados, ambiente e todas as amostras ficam em
`benchmarks/results/algorithms.json` e `algorithms.csv`. O benchmark roda separado
da suíte normal e não estabelece um limite de tempo para aprovação. Ele não mede
renderização nem instrumentação e não substitui a análise assintótica.

[Diagnóstico, correções, validação e limitações](docs/validacao.md).
