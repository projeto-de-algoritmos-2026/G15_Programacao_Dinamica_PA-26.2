# Arquitetura do núcleo

## Separação de responsabilidades

| Arquivo | Responsabilidade |
| --- | --- |
| `src/types/index.ts` | Contratos de algoritmos, funções, tokens e análise |
| `src/algorithms/sequenceAlignment.ts` | Alinhamento genérico por programação dinâmica |
| `src/algorithms/lis.ts` | LIS numérica com DP quadrática e predecessores |
| `src/core/tokenizer.ts` | Tokenização Acorn e reexportação compatível da comparação |
| `src/core/tokenComparison.ts` | Igualdade de tipo/lexema sem dependência de Acorn |
| `src/core/parser.ts` | Validação sintática e extração de declarações suportadas |
| `src/core/functionMatcher.ts` | Correspondência por nomes únicos |
| `src/core/errors.ts` | Erros estruturados de sintaxe e ambiguidade |
| `src/core/analyzer.ts` | Coordenação e consolidação dos resultados |

Os algoritmos importam somente tipos de domínio, sem dependência de Acorn ou
React. O núcleo utiliza Acorn para parsing/tokenização, sem executar o código.
Os componentes em `src/components/` apresentam esses contratos sem reimplementar
os algoritmos. `src/core/analysis.worker.ts` é o ponto de execução isolada da
interface; o motor não depende do worker. `src/utils/metrics.ts` deriva métricas
dos resultados e `src/utils/files.ts` valida importações locais.

## Fluxo

1. `analyzeCode(before, after, options?)` chama `parseFunctions` em cada versão.
2. O Acorn valida o arquivo inteiro e emite tokens com localização na mesma
   passagem. O parser seleciona declarações nomeadas no nível superior e percorre
   os tokens uma vez para atribuí-los às funções.
3. `matchFunctions` agrupa nomes em mapas, rejeita duplicatas e classifica
   funções adicionadas, removidas e correspondentes.
4. O motor calcula as posições relativas apenas entre correspondentes, aplica
   LIS e seleciona o complemento como um conjunto mínimo de movimentos.
5. Cada par correspondente é alinhado por tokens. `modified` e `reordered` são
   indicadores independentes e podem ser verdadeiros simultaneamente.
6. O resultado retorna os dados completos e um resumo numérico.

Os resultados não dependem de estado global, rede, banco ou componentes. As
entradas não são modificadas. As funções e operações conservam referências aos
tokens extraídos para permitir a associação entre matriz, diff e código-fonte.

## Coordenadas e conteúdo

- `start` e `end`: offsets UTF-16 no arquivo completo, com fim exclusivo, conforme
  `String.prototype.slice` e Acorn.
- `startLine` e `endLine`: linhas a partir de 1; colunas de tokens a partir de 0.
- `position`: índice a partir de 0 entre declarações de função suportadas no arquivo.
- `relativePosition`: `start / source.length`, útil para posicionamento visual.
- `source`: trecho exato da declaração, preservando formatação e comentários
  internos. O prefixo de exportação e comentários anteriores não fazem parte dele.
- `tokens`: tipo, lexema original e coordenadas absolutas; sem comentários ou EOF.

A tokenização preserva espaços e texto semelhante a comentários dentro de
strings, expressões regulares e partes textuais de templates. Comentários,
indentação e espaços entre tokens não participam da comparação. Cabeçalho,
parâmetros e funções aninhadas pertencem ao conteúdo da declaração extraída.

## Contrato do resultado

| Campo | Conteúdo |
| --- | --- |
| `beforeFunctions`, `afterFunctions` | Funções extraídas em ordem de arquivo |
| `added`, `removed` | Funções sem nome correspondente na outra versão |
| `matched` | Pares na ordem anterior, alinhamento e indicadores independentes |
| `order.beforeOrder`, `order.afterOrder` | Ordens filtradas para correspondentes |
| `order.positions` | Ranks posteriores na ordem anterior |
| `order.lis` | Comprimento, elementos, índices, DP e predecessores |
| `order.stationary` | Nomes mantidos na explicação selecionada |
| `order.movements` | Complemento da LIS e coordenadas de origem/destino |
| `order.minimumMovements` | Quantidade mínima para essa ordem de correspondentes |
| `summary` | Contagens de funções e indicadores |

`summary.modified` e `summary.reordered` podem se sobrepor. `unchanged` conta
somente pares sem nenhum desses indicadores. Uma função mantida na LIS pode
aparecer em outro índice absoluto devido a adições, remoções ou movimentos de
outras funções.

## Erros públicos

`JavaScriptSyntaxError` estende `SyntaxError` e disponibiliza `position`, `line`,
`column`, `version` (`before`/`after` no motor) e `cause`. Um erro em qualquer
trecho impede a análise; não se devolve extração parcial de um arquivo inválido.
`tokenize` valida apenas léxico, enquanto `parseFunctions` valida toda a gramática.

`DuplicateFunctionNamesError` estende `Error` e disponibiliza `duplicates`: lista
de nomes, versão e todas as declarações envolvidas, inclusive nomes duplicados
sem correspondente. Nomes são comparados exatamente e com distinção de caixa.
O padrão `script` permite diagnosticar declarações duplicadas aceitas nessa
gramática; em código estrito ou módulo, o Acorn também pode rejeitá-las como erro
sintático antes da correspondência.

Não há inferência de renomeação, equivalência semântica ou autoria de alterações.
Todos os resultados são comparações lexicais e uma explicação de ordem relativa.

## Integração da etapa 3

`App` coordena versões, arquivos, exemplo, modo de parsing e estados de análise.
Cada execução cria um worker e o termina ao receber resultado ou erro; o worker
também é encerrado ao desmontar a aplicação. Alterações posteriores são comparadas
com o snapshot de entrada da última execução para sinalizar resultados antigos.

`CodeEditor` carrega Monaco localmente. `AnalysisPanel` apresenta métricas, abas,
filtros e seleção. `AlignedDiff` consome exclusivamente as operações do núcleo;
`MovementGraph` consome a LIS e o conjunto mínimo já calculados. `DPMatrix`
apresenta matriz e caminho com navegação em blocos e inspeção por célula.
O laboratório e seu contrato de eventos estão descritos em `visualizacao.md`.

Limites opcionais do motor são validados antes do parsing (caracteres), antes da
LIS (quantidade de funções) e antes dos alinhamentos (soma das células). Entradas
acima dos limites causam `AnalysisLimitError`. O limite de funções inclui as duas
versões. Custos e limites não mudam as recorrências nem os desempates.

## Refinamentos da etapa 5

`core/tokenComparison.ts` contém apenas a igualdade de tipo e lexema, sem importar
Acorn em tempo de execução. `tokenizer.ts` mantém sua reexportação pública para
compatibilidade. Os laboratórios importam a comparação leve; o parser permanece
no worker de análise. Não houve alteração nos formatos dos resultados públicos.

Cada editor invalida leituras de arquivo pendentes por geração quando mudam
código, nome, processamento ou revisão da área de trabalho. Leituras mais antigas,
erros antigos e componentes desmontados não podem sobrescrever a entrada atual.
A revisão também muda em Limpar, Inverter e Carregar exemplo, mesmo quando as
strings anteriores já estavam vazias.

Os benchmarks têm configuração TypeScript de ambiente Node separada da aplicação,
mas participam da verificação estrita do build. As ferramentas temporárias de QA
do navegador não foram adicionadas às dependências do projeto.

## Diagrama da arquitetura real

```mermaid
flowchart LR
  U["Pessoa: código, arquivos e exemplos"] --> A["App: versões e estado da análise"]
  A --> E["CodeEditor: Monaco local"]
  E --> A
  A --> W["analysis.worker"]
  W --> C["analyzeCode: parser, correspondência e algoritmos"]
  C --> W
  W --> R["AnalysisResult"]
  R --> P["AnalysisPanel: métricas, filtros e abas"]
  P --> D["AlignedDiff, DPMatrix e MovementGraph"]
  P --> L["Algorithm Lab"]
  L --> SW["lab.worker: alinhamento experimental"]
  SW --> SA["Sequence Alignment com eventos opcionais"]
  L --> LI["LIS com eventos opcionais"]
  L --> H["useAlgorithmPlayback: temporizador e navegação"]
```

O diagrama usa workers do navegador, não um servidor remoto. O motor também pode
ser chamado diretamente nos testes sem React ou worker. `src/types/index.ts`
define `ParsedFunction`, `CodeToken`, `AlignmentResult`, `LISResult` e
`AnalysisResult`; `src/types/visualization.ts` define os eventos incrementais e os
resultados instrumentados. Detalhes do laboratório estão em [Visualização](visualizacao.md).

## Estados e ciclo de vida

`App` mantém código original/modificado, nomes dos arquivos, modo script/módulo,
exemplo selecionado, última análise, erro, indicador busy e aba ativa. O snapshot
de entrada da última análise permite derivar o estado desatualizado sem alterar
os dados antigos. O painel desatualizado é ocultado, e o botão passa a
**Atualizar comparação**. Carregar exemplo e Limpar descartam o resultado anterior;
Inverter altera as versões e sinaliza desatualização quando os dados mudam.
**Testar com um exemplo** carrega as versões e compara os valores diretamente,
sem depender da atualização assíncrona do estado dos editores. O resultado só
aparece após comparar; opções e laboratório ficam recolhidos por padrão.
O laboratório é carregado sob demanda e desmontado ao fechar ou trocar de aba.

Cada análise cria um worker, que é terminado ao concluir ou falhar; desmontar App
também o encerra. Os editores ficam read-only durante a análise. Leituras de arquivo
mais antigas não podem sobrescrever uma geração nova de código, nomes ou ações.
Os erros sintáticos identificam versão, linha e coluna; duplicatas e limites têm
mensagens próprias. Falhas de worker orientam a recarregar e tentar novamente.

O painel mantém filtro e função selecionada. O laboratório tem uma cópia separada
de custos/ordem: não modifica a análise principal. Chaves de dataset desmontam a
reprodução ao trocar função, parâmetros, ordem ou orientação. A troca de aba
remove o laboratório; o cleanup cancela temporizadores e workers. A paginação
mantém o número de elementos DOM limitado, sem descartar dados do resultado.

## Entrega estática

O Vite usa a base do repositório no Pages. HTML, CSS, módulos dinâmicos e workers
são servidos estaticamente; somente o build requer Node. O workflow executa
validações antes de preparar o artefato `dist/`. A habilitação e a verificação do
serviço remoto são passos explícitos descritos em [Publicação](publicacao.md).
