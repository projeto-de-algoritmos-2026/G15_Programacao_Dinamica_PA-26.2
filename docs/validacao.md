# CodeTrace — relatório da Etapa 5

Data: 7 de dezembro de 2026. Repositório: `projeto-de-algoritmos-2026/G15_Programacao_Dinamica_PA-26.2`.
HEAD inicial e final: `28e4993` (Atualizacao de Algoritmos). A árvore estava limpa
no diagnóstico. Foram examinados os cinco commits existentes; nenhum commit ou
push foi realizado nesta etapa.

## Diagnóstico inicial

- 113 testes aprovados em sete arquivos; nenhum reprovado.
- `npm run build`: aprovado, com aviso de chunk do Monaco acima de 500 KB.
- `npm run lint`: aprovado sem avisos.
- `npm audit --json`: zero vulnerabilidades conhecidas nas dependências instaladas.
- Matriz, backtracking, LIS, grafos, controles e experimentos já existiam. Não foram
  presumidas funcionalidades ausentes como implementadas. Drag and drop, aplicação
  dos custos experimentais à análise principal e animação contínua das curvas SVG
  permanecem opcionais ausentes.

Problemas encontrados na inspeção e nas validações:

1. Para gaps fracionários, a borda calculada por multiplicação podia diferir da
   adição testada no backtracking. Exemplo IEEE 754: `6*0.1` é
   `0.6000000000000001`, enquanto `5*0.1+0.1` é `0.6`. Na primeira coluna,
   a reconstrução podia escolher indevidamente uma inserção e não terminar.
2. Leituras assíncronas antigas de arquivos não eram invalidadas após Limpar,
   Carregar exemplo, Inverter, editar, iniciar análise ou selecionar outro arquivo.
3. O motor aceitava custos inválidos quando não havia pares a alinhar; a LIS
   aceitava arrays esparsos e podia produzir elementos ausentes.
4. A troca de página no editor experimental recompunha a sequência e reexecutava
   a LIS desnecessariamente; o estado sem correspondentes mostrava índices sem dados.
5. A interface não dizia de forma direta no resultado que regiões externas às
   funções não são comparadas. Alguns contêineres nomeados não tinham papéis ARIA.
6. Uma comparação simples importava o tokenizador e levava Acorn ao pacote da UI
   e ao worker do laboratório, embora esse worker só receba tokens já extraídos.
7. O cenário misto existente era útil, mas sua matriz não cabia em um único bloco.

## Correções realizadas

- Bordas acumuladas pela mesma adição usada nas transições; primeira coluna
  tratada explicitamente no backtracking. Nenhum desempate foi alterado.
- Validação de custos compartilhada; arrays LIS esparsos rejeitados. Recorrências,
  complexidades e formatos dos resultados públicos foram preservados.
- Importações protegidas por geração/requisição e cleanup; respostas e erros
  obsoletos são descartados sem sobrescrever o estado atual.
- Sequência experimental memorizada; tratamento explícito de LIS sem pares;
  célula atual não é inventada antes de começar; rótulos e legendas acessíveis.
- Contêineres com `role=group`/`role=region`, foco do atalho de navegação preservado
  e escopo da análise explicitado no rodapé de resultados.
- `core/tokenComparison.ts` concentra a comparação leve. A exportação antiga no
  tokenizador foi mantida. Não foi feita refatoração ampla dos componentes.
- Novo cenário Apresentação — revisão de estoque, selecionado inicialmente.
  A função subtotal muda de `qty * 10` para `qty * 12`: matriz real 13 × 13,
  169 células, 11 matches, uma substituição e custo 3. A ordem das correspondentes
  produz `[2,0,1]`, LIS única `[0,1]` (hasStock, label), mínimo de um movimento.
  Há uma adicionada, uma removida, uma modificada e duas preservadas. Subtotal é
  modificada e candidata ao movimento simultaneamente. As matrizes de até 16
  linhas são exibidas sem rolagem vertical interna; matrizes maiores continuam paginadas.

## Testes e validações

- Inicial: 113 testes. Final: 140 testes, em oito arquivos. Adicionados: 27.
- Final: 140 aprovados, zero reprovados. Os testes anteriores foram preservados.
- `npm run benchmark`: um teste separado aprovado; não faz parte dos 140.
- Alinhamento: 180 casos determinísticos com seed `0xc0de2026`, comparados à
  enumeração de caminhos por força bruta. Verificados reconstrução das duas
  sequências, soma dos custos, última célula, caminho e limites dos índices.
  Testes explícitos cobrem inserções/remoções nas três posições, repetições,
  diferenças completas, gaps fracionários, parâmetros inválidos e gaps distintos
  de valores null/undefined. Os casos de empates e custos já existentes continuam passando.
- LIS: 200 entradas com seed `0x1152026`, comparadas à enumeração de subsequências;
  índices, ordem estrita, comprimentos, predecessores e ausência de ciclos validados.
  Exemplo da disciplina `[2,3,14,5,9,8,4]`: comprimento 4.
- Movimentos mínimos: busca independente por remoção/reinserção em todas as 120
  permutações de cinco elementos, validando a quantidade e as funções mantidas.
- Integração: parser, tokens, correspondência, métricas, renomeação como remoção +
  adição, alterações externas, código não executado, duplicatas, orçamento de células
  somado e cenário de apresentação. Referências por força bruta ficam apenas nos testes.
- Registros de visualização: suíte anterior continua verificando eventos,
  preenchimento, predecessores, reconstrução, custos e limites.

QA em navegador: automação de interações em Chrome e inspeção das capturas,
contra `npm run preview` do build de produção. Nenhuma alegação de sessão manual
com leitor de tela ou de testes em Safari/Firefox. Sem nova infraestrutura de
componentes React no projeto; Playwright e axe foram usados como ferramentas temporárias.

Fluxos executados: tela inicial, ausência de código, quatro exemplos, importação,
leitura atrasada após Limpar/exemplo, importação mais recente vencendo a antiga,
edição, inversão, limpeza, filtros, abas, erros de sintaxe e duplicatas, ausência de
funções/pares, resultado desatualizado, worker que falha ao carregar, conteúdo HTML
renderizado como texto e fonte com throw sem execução. Os laboratórios foram
verificados nos exemplos de refatoração, reorganização e alterações mistas: início,
pausa, continuação, avanço, retrocesso, reinício, velocidade, fim, troca de função,
troca de aba e alteração de custos/ordem sem modificar métricas principais.

Resoluções executadas: 1920×1080, 1440×900, 1366×768, 768×1024 e 390×844; sem
estouro horizontal da página, com editores verticais no celular. Matrizes e grafos
mantêm rolagem própria. Entradas próximas de dois milhões de células concluíram;
acima do limite houve rejeição explícita. Tabelas grandes, grafos entre páginas e
resultados sem animação já foram revalidados nos testes de laboratório.

Auditoria axe com regras WCAG 2 A/AA e 2.1 AA nos estados inicial, visão geral,
alinhamento e LIS: 0 violações automáticas encontradas.
Itens de contraste ficaram inconclusivos em camadas do Monaco e elementos
sobrepostos durante a auditoria, mesmo quando os pontos inspecionados não tinham
obstrução real. A paleta e as capturas foram revisadas, mas isso não constitui
certificação WCAG ou validação integral por leitor de tela. A auditoria final
não manteve avisos ARIA pendentes nos estados examinados.

## Desempenho

Pacotes minificados (unidade KB do Vite, sem gzip): principal 398,05 → 281,57 KB
(redução aproximada de 29,3%); worker do laboratório 120,28 → 2,66 KB (97,8%).
O chunk do Monaco permanece com aproximadamente 2,81 MB e é carregado separadamente.
O aviso não foi ocultado nem tratado com aumento artificial do limite de warning.

Benchmark executado por `npm run benchmark`: Node v26.7.0,
darwin 27.0.0, arm64,
Apple M5, 10 CPUs lógicas,
17179869184 bytes de RAM. Seed 3235782694; cinco aquecimentos e
21 repetições por tamanho. Timestamp UTC: 2026-12-07T17:07:48.654Z.
Aquecimento e geração de entradas ficam fora da região medida. As chamadas puras
incluem alocação da saída, mas não callbacks, registro, renderização ou animação.

| Algoritmo | Tamanho | Estados | Comparações de preenchimento | Mediana (ms) |
| --- | ---: | ---: | ---: | ---: |
| Sequence Alignment | 25 | 676 | 625 | 0.037333 |
| Sequence Alignment | 50 | 2601 | 2500 | 0.019917 |
| Sequence Alignment | 100 | 10201 | 10000 | 0.078666 |
| Sequence Alignment | 200 | 40401 | 40000 | 0.285708 |
| Sequence Alignment | 400 | 160801 | 160000 | 0.639333 |
| LIS | 10 | 10 | 45 | 0.002250 |
| LIS | 25 | 25 | 300 | 0.007166 |
| LIS | 50 | 50 | 1225 | 0.003875 |
| LIS | 100 | 100 | 4950 | 0.009875 |
| LIS | 200 | 200 | 19900 | 0.036750 |
| LIS | 400 | 400 | 79800 | 0.128625 |

No alinhamento, tamanho significa n×n tokens; estados incluem a linha/coluna vazias.
Comparações são as n² comparações do interior, excluindo comparações adicionais do
backtracking. Na LIS, são os pares j<i. Essas contagens são dimensões exatas dos
laços, não medições por instrumentação. Tempos são medidos e todas as amostras,
mínimos/máximos e ambiente estão em `benchmarks/results/algorithms.json` e `.csv`.
Não houve controle de GC, carga do sistema ou frequência da CPU. JIT pode tornar
um tamanho pequeno posterior mais rápido que o anterior. Uma medição isolada não
prova complexidade assintótica; não foram impostos thresholds de aprovação.

Limites preservados: 100.000 caracteres por versão; importação de 100.000 bytes;
500 declarações somadas; dois milhões de células somadas. Limites são verificados
antes das matrizes. Animação: 2.500 células SA e 80 elementos LIS. Paginação:
16×16 células, 30 índices, 20 funções por coluna e 80 operações de diff. Não há
truncamento silencioso e não há cópia de matriz por quadro.

## Segurança, privacidade e dependências

Acorn analisa texto; não há eval/Function para analisar o código recebido.
Testes com throw no nível superior e corpos de funções confirmam que a fonte não é
executada. Renderização usa texto React, sem inserção de HTML bruto. Importação
valida extensão e bytes; o parser valida sintaxe. O tipo MIME não é usado como
prova de segurança porque depende do sistema e pode estar vazio.

Nas sessões auditadas, nenhuma requisição de código ou outro recurso foi feita a
origens externas. Os workers e Monaco foram carregados localmente. A navegação
voluntária ao link do repositório é separada do processamento. A busca de padrões
comuns de chaves/credenciais na árvore atual não encontrou ocorrências; trata-se
de uma verificação de padrões, não de auditoria forense de todo o histórico.

`npm audit` retornou zero vulnerabilidades conhecidas. Não foram adicionadas,
removidas ou atualizadas dependências do projeto; `package-lock.json` não mudou.
`package.json` ganhou apenas `npm run benchmark`. Ferramentas temporárias de QA
ficam fora do repositório do produto.

## Estado final

`npm test`, `npm run build` e `npm run lint` aprovados. Lint sem avisos.
Build com o aviso conhecido de tamanho do Monaco. `git diff --check` sem problemas.
Benchmark e testes de navegador executados com sucesso. Sem commit ou push.
A configuração Node dos benchmarks é separada da aplicação e participa do build estrito.

Arquivos criados:

- `benchmarks/algorithms.bench.ts`
- `benchmarks/results/algorithms.csv`
- `benchmarks/results/algorithms.json`
- `docs/validacao.md`
- `src/core/tokenComparison.ts`
- `src/examples/presentation.ts`
- `tests/validation.test.ts`
- `tsconfig.benchmark.json`
- `vitest.benchmark.config.ts`

Arquivos modificados:

- `README.md`
- `docs/algoritmos.md`
- `docs/arquitetura.md`
- `docs/visualizacao.md`
- `package.json`
- `src/App.tsx`
- `src/algorithms/execution.ts`
- `src/algorithms/lis.ts`
- `src/algorithms/sequenceAlignment.ts`
- `src/components/AlignedDiff.tsx`
- `src/components/AnalysisPanel.tsx`
- `src/components/CodeEditor.tsx`
- `src/components/DPMatrix.tsx`
- `src/components/MovementGraph.tsx`
- `src/components/visualization/LISLab.tsx`
- `src/components/visualization/SequenceAlignmentLab.tsx`
- `src/core/analyzer.ts`
- `src/core/tokenizer.ts`
- `src/index.css`
- `tsconfig.json`

## Limitações registradas na etapa 5 e entrega final

- Somente declarações nomeadas de função no nível superior. Métodos, expressões,
  arrow functions e regiões externas não são comparados como unidades de análise.
- Renomeações são adição/remoção; grafia de literais é conservada. Similaridade
  lexical não implica equivalência semântica, segurança, ausência de bugs ou
  preservação do arquivo inteiro. Inserção automática de ponto e vírgula pode
  mudar comportamento mesmo quando os tokens comparados são iguais.
- Movimentos são uma explicação mínima no modelo remover/reinserir; não uma
  reconstituição histórica. Fora do cenário de apresentação podem existir empates.
- Memória quadrática do alinhamento e adicional quadrático dos registros LIS são
  limitados, mas não eliminados. O Monaco ainda é volumoso.
- Não houve testes em outros navegadores, dispositivos físicos ou leitores de tela.
  A auditoria automática tem itens de contraste inconclusivos. Não se afirma
  conformidade WCAG integral nem ausência de todas as classes de vulnerabilidade.
- Funcionalidades opcionais pendentes da etapa 4 não foram acrescentadas.
  A etapa 6 preparou documentação e publicação; ver `publicacao.md` para as ações
  remotas e os TODOs acadêmicos. Validação com leitores de tela/outros navegadores
  e análise de carga do Monaco continuam como limitações conhecidas.
  Nenhum bug bloqueador conhecido permanece nos fluxos testados.
