# CodeTrace

**Disciplina:** Projeto de Algoritmos — Universidade de Brasília (UnB)<br>
**Conteúdo:** Programação Dinâmica<br>
**Número do grupo:** 15<br>
**Semestre:** 2026.2

## Alunos

| Matrícula | Aluno |
| --- | --- |
| TODO: informar matrícula(s) | TODO: informar nome(s) completo(s) dos integrantes |

## Sobre

O CodeTrace compara duas versões de código JavaScript para separar alterações no
conteúdo das funções de mudanças em sua organização. Um diff por linhas pode
mostrar uma função deslocada como um bloco removido e outro adicionado. Aqui, as
funções são primeiro relacionadas por seus nomes únicos; depois, seus tokens e
sua ordem relativa são analisados separadamente.

O **Sequence Alignment** encontra um alinhamento global de menor custo entre os
tokens de cada par de funções. A **Longest Increasing Subsequence (LIS)** identifica
uma ordem relativa que pode ser mantida e um conjunto mínimo de funções a mover.
Uma função pode ser modificada e reordenada ao mesmo tempo. O projeto complementa
ferramentas convencionais de diff e não realiza análise semântica completa.

![Visão geral do CodeTrace com dois editores, métricas e classificações de funções](docs/assets/screenshots/overview.png)

Análise real do exemplo **Apresentação · revisão de estoque**: uma função adicionada,
uma removida, uma modificada, duas com tokens preservados e um movimento mínimo.

**Publicação:** configuração de GitHub Pages preparada; aplicação ainda não publicada
na verificação de 07/12/2026. O endereço esperado é
<https://projeto-de-algoritmos-2026.github.io/G15_Programacao_Dinamica_PA-26.2/>;
essa URL retornou HTTP 404 e não deve ser tratada como demonstração disponível.
Consulte [Publicação](docs/publicacao.md) para habilitar e verificar o deploy.

## Funcionalidades

- Dois editores JavaScript com sintaxe destacada, linhas numeradas, edição, colagem
  e importação de arquivos `.js`; inversão e limpeza das versões.
- Parser Acorn para declarações nomeadas de função no nível superior; modos script
  e módulo ES, com suporte às declarações assíncronas e geradoras.
- Correspondência por nome único, com adições, remoções, alterações de tokens e
  possíveis movimentos mínimos. Nomes duplicados e erros sintáticos são explícitos.
- Resultados com filtros, seleção de funções, diff de tokens, similaridade lexical,
  contagens e tempo medido; aviso quando o código muda após a última análise.
- Matriz real de alinhamento, custos candidatos, empates, preenchimento passo a
  passo e reconstrução pelo caminho ótimo retornado pelo algoritmo.
- Vetores L/predecessores da LIS, comparações, reconstrução e grafo SVG selecionável.
- Reprodução, pausa, continuação, avanço, retrocesso, reinício, fim e velocidade.
- Custos experimentais de mismatch/gap e reorganização com botões; os experimentos
  não alteram silenciosamente os códigos ou as métricas da análise principal.
- Quatro exemplos: apresentação, refatoração, reordenação e alterações combinadas.
- Processamento local em Web Workers, sem backend ou envio do código para análise.

## Screenshots

Capturas diretas do build de produção no Chrome, com viewport desktop de
1440 × 1000. Algumas imagens enquadram uma área completa da página para conservar
a legibilidade. As imagens podem ser abertas em tamanho original. O cenário e as
ações de captura estão descritos em [Capturas](docs/capturas.md).

### Comparação de código

![Diff de tokens mostrando matches, inserções, remoções e substituições em uma função total](docs/assets/screenshots/code-comparison.png)

A função selecionada é comparada por operações do algoritmo do projeto. O símbolo
∅ representa um gap; as quatro operações aparecem neste exemplo de importação.

### Sequence Alignment

![Matriz intermediária com a célula D10,10, seus custos candidatos e controles de reprodução](docs/assets/screenshots/sequence-alignment.png)

Na função `subtotal`, a troca do literal `10` por `12` tem custo de substituição 3.
A célula atual, as dependências e as células ainda pendentes são diferenciadas.

### Reconstrução do alinhamento

![Backtracking com o caminho ótimo na matriz e o alinhamento final da função subtotal](docs/assets/screenshots/alignment-backtracking.png)

O backtracking percorre o caminho retornado pelo núcleo. A solução final contém
11 matches, uma substituição e custo total 3.

### Maior Subsequência Crescente

![Tabela da LIS com posições, vetor L, predecessores, subsequência reconstruída e mínimo de movimentos](docs/assets/screenshots/lis-visualization.png)

A sequência `[2, 0, 1]` produz LIS `[0, 1]`, preservando a ordem de `hasStock` e
`label`. Entre três correspondentes, basta mover uma função nesse modelo.

### Grafo de movimentações

![Grafo conectando as ordens original e modificada com subtotal selecionada e funções adicionadas e removidas separadas](docs/assets/screenshots/movement-graph.png)

As linhas contínuas identificam a LIS; o tracejado identifica um possível movimento.
A marca M indica conteúdo modificado. Adições e remoções ficam fora da sequência.

## Algoritmos utilizados

### Sequence Alignment

Para n tokens originais e m tokens modificados, `D[i][j]` é o custo mínimo de
alinhar os prefixos de comprimentos i e j. Os custos padrão são match **0**,
mismatch **3** e gap **2**.

```text
D[0][0] = 0; D[i][0] = i × gap; D[0][j] = j × gap
D[i][j] = min(D[i−1][j−1] + (iguais ? match : mismatch),
              D[i−1][j] + gap,
              D[i][j−1] + gap)
```

O preenchimento é bottom-up. A reconstrução começa em `(n,m)` e segue os custos
armazenados até `(0,0)`. Em empate, a preferência é diagonal, remoção e inserção.
O resultado inclui matriz, caminho, operações e custo ótimo. Tempo e espaço são
**O(nm)**, ou **O((n+1)(m+1))** para expressar também as entradas vazias; o
backtracking custa O(n+m). No CodeTrace, o algoritmo explica alterações lexicais
em funções correspondentes, como `qty * 10` → `qty * 12`.

### Longest Increasing Subsequence

O motor mantém somente as funções correspondentes. Percorrendo seus nomes na
ordem original, substitui cada nome por sua posição na nova ordem, em base 0.
`L[i]` é o comprimento da maior subsequência estritamente crescente terminada em i.

```text
L[i] = 1 + max({L[j] : j < i e posições[j] < posições[i]} ∪ {0})
Base: L[i] = 1; predecessor[i] = −1
```

A implementação testa todos os j anteriores e registra o predecessor de cada
melhoria. Escolhe o primeiro final ótimo, segue seus predecessores até −1 e inverte
a sequência reconstruída. Para k correspondentes, usa **O(k²) de tempo e O(k) de
espaço**. O complemento de uma LIS fornece `k − comprimento da LIS` movimentos
mínimos, considerando um movimento como remoção e reinserção de uma função.

Exemplo: `[subtotal, hasStock, label]` → `[hasStock, label, subtotal]` produz
`[2,0,1]`. A LIS `[0,1]` mantém duas funções; uma precisa ser movida. Pode haver
outras soluções ótimas em outros casos; isso não revela o histórico das edições.

As [recorrências, exemplos calculados e integração](docs/algoritmos.md), a
[prova dos movimentos mínimos e custos do motor](docs/complexidade.md) e os
[contratos de visualização](docs/visualizacao.md) estão na documentação técnica.

## Tecnologias

| Tecnologia | Uso no projeto |
| --- | --- |
| React e TypeScript estrito | Componentes, estados e contratos tipados |
| Vite | Desenvolvimento, build estático e empacotamento dos workers |
| Acorn | Parsing e tokenização JavaScript, sem executar a entrada |
| Monaco Editor e adaptador React | Edição local com sintaxe e numeração de linhas |
| Lucide React | Ícones da interface |
| CSS | Tema escuro, responsividade e estados visuais |
| Vitest | Testes automatizados e execução separada dos benchmarks |
| Oxlint | Verificação estática do código |
| Web Workers | Execução da análise e do laboratório de alinhamento fora da UI |

As versões exatas instaladas são determinadas pelo `package-lock.json`.

## Instalação

Pré-requisitos: Git, Node.js **26.7.0** e npm. Essa é a versão verificada localmente,
registrada em `.nvmrc` e utilizada pelo workflow. A aplicação publicada precisa
apenas de um navegador moderno; o QA foi realizado no Chrome desktop.

```sh
git clone https://github.com/projeto-de-algoritmos-2026/G15_Programacao_Dinamica_PA-26.2.git
cd G15_Programacao_Dinamica_PA-26.2
# Se utilizar nvm:
nvm use
npm ci
npm run dev
```

Abra a URL **Local** indicada pelo Vite. Ela inclui
`/G15_Programacao_Dinamica_PA-26.2/`; a porta padrão é 5173, se estiver disponível.
`npm ci` foi verificado com o lockfile existente. As alterações desta entrega
precisam estar enviadas ao repositório para aparecerem em uma nova clonagem.

## Uso

1. Insira, cole ou importe as versões original e modificada. Para começar sem
   editar, selecione **Apresentação · revisão de estoque** e **Carregar exemplo**.
2. Escolha **Script .js** ou **Módulo ES** conforme a sintaxe e clique em
   **Analisar código**. As versões podem estar vazias de um lado para estudar adições/remoções.
3. Consulte métricas e filtros na **Visão geral**; selecione uma função.
4. Em **Alterações de código**, examine os tokens preservados, adicionados,
   removidos e substituídos. `∅` é um gap e não um token do código.
5. Abra **Movimentações** para selecionar conexões e comparar as duas ordens.
6. Em **Algoritmos → Sequence Alignment Lab**, selecione uma correspondente,
   avance pelas células e use **Iniciar backtracking** ou **Resultado final**.
7. Em **LIS Lab**, acompanhe L e predecessores. A orientação padrão reproduz o
   motor; a alternativa converte a nova ordem em posições originais.
8. Experimente custos ou ordem usando os controles locais. Uma nova análise
   principal continua usando os custos padrão; os experimentos não a sobrescrevem.

Total de funções analisadas = correspondentes + adicionadas + removidas,
contando cada par uma vez. Preservadas = funções com tokens iguais, inclusive
reordenadas. Modificação e movimentação podem se sobrepor.

Similaridade lexical = matches / total de operações de alinhamento × 100,
agregada somente entre correspondentes. Sem tokens comparáveis, exibe **—**.
Tempo de processamento é medido separadamente da reprodução da animação.

## Arquitetura

```text
src/
  algorithms/                 Sequence Alignment, LIS e registro opcional de eventos
  core/                       Parser, tokenização, correspondência, motor e workers
  types/                      Contratos de domínio e visualização
  components/                 Editores, resultados, diff, matriz e grafo
    visualization/            Laboratórios, recorrências e controles
  hooks/                      Controle compartilhado de reprodução
  utils/                      Métricas, importação e reprodução de eventos
  examples/                   Quatro cenários de código
benchmarks/                   Medições reproduzíveis e resultados reais
tests/                       Testes de algoritmos e integração
docs/                        Documentação e screenshots
.github/workflows/deploy.yml  Validação e publicação estática
```

Os algoritmos não importam React. `analyzeCode` integra extração, correspondência,
alinhamento e LIS. O relatório completo volta ao React por um worker. As
visualizações consomem resultados/eventos do núcleo, sem reimplementar a DP.
Consulte o [diagrama e os contratos da arquitetura](docs/arquitetura.md).

## Testes e qualidade

```sh
npm test
npm run build
npm run lint
npm run benchmark
npm run preview
```

Na validação final: **140 testes aprovados em oito arquivos**, build aprovado e
lint sem avisos. O benchmark é uma execução separada, com um teste adicional.
Não foi calculado percentual de cobertura.

Os testes cobrem vazios, repetições, edições, custos e empates, sintaxe, tokens,
nomes duplicados, renomeações, limites, movimentos e alterações simultâneas.
Além de exemplos conhecidos, a validação compara 180 casos de alinhamento a força
bruta, 200 casos de LIS à enumeração e todas as 120 permutações de cinco funções
a uma busca independente de remoção/reinserção. Os geradores têm seeds fixas e as
referências ficam exclusivamente nos testes.

O QA da etapa 5 incluiu cinco resoluções, importações atrasadas, recuperação após
erros, controles dos laboratórios e limites de processamento. Nesta entrega, o
build também foi executado e capturado no prefixo do Pages, verificando editores,
workers e assets. O aviso de chunk volumoso do Monaco continua visível no build.

Veja [Validação](docs/validacao.md) e [Experimentos](docs/experimentos.md), com
metodologia, ambiente e resultados medidos. A configuração CI está preparada, mas
não há badge de aprovação remota: o workflow desta entrega ainda não foi enviado
nem executado por esta etapa no GitHub.

## Limitações conhecidas

- Somente JavaScript e declarações nomeadas no nível superior. Métodos, arrow
  functions e expressões de função não são extraídos como unidades independentes.
- Correspondência por nome exato e único. Renomear significa remoção + adição;
  duplicatas impedem uma correspondência ambígua.
- Espaços e comentários fora de literais são ignorados. Grafia de identificadores,
  operadores e literais é preservada: trocar aspas ou `1` por `1.0` conta como alteração.
- Regiões externas às funções e prefixos de exportação não entram na comparação.
  Similaridade de tokens não significa equivalência semântica, ausência de bugs ou
  preservação do arquivo inteiro; quebras de linha podem influenciar a gramática.
- O conjunto mínimo de movimentos e o alinhamento podem não ser únicos. São
  explicações das duas versões, não uma reconstrução histórica do desenvolvimento.
- Limites: 100.000 caracteres por versão, 100.000 bytes por arquivo importado,
  500 declarações somadas e 2.000.000 de células somadas entre correspondentes.
  Entradas acima dos limites são rejeitadas antes das matrizes, sem truncamento.
- Animação detalhada até 2.500 células SA ou 80 elementos LIS. Resultados maiores
  continuam disponíveis em páginas: matriz 16 × 16, LIS 30 índices, grafo 20 funções
  por coluna e diff 80 operações. A matriz completa ainda usa memória quadrática.
- Drag and drop, aplicação dos custos experimentais à análise geral e animação
  contínua das curvas não foram implementados. Reorganização usa botões.
- Monaco é volumoso. Não houve validação com Safari, Firefox, dispositivos físicos
  ou leitores de tela; a auditoria automática de acessibilidade tem itens inconclusivos.

## Apresentação

**Vídeo:** TODO: gravar e inserir o link público; confirmar o formato solicitado
pela turma. Não há gravação disponível nesta entrega.

O [roteiro de apresentação](docs/apresentacao.md) organiza a explicação e as ações
na interface, com o cenário compacto e os resultados verificáveis. Não pressupõe
uma duração obrigatória.

## Publicação

O workflow [deploy.yml](.github/workflows/deploy.yml) instala pelo lockfile,
executa testes/lint/build e prepara `dist/`. Pull requests validam sem publicar.
A publicação exige envio à branch `main` e Pages configurado como **GitHub Actions**.
Nenhuma configuração remota foi alterada automaticamente. Veja as
[instruções de publicação e verificação](docs/publicacao.md).

## Documentação adicional

- [Algoritmos e exemplos calculados](docs/algoritmos.md)
- [Complexidade do núcleo e das visualizações](docs/complexidade.md)
- [Arquitetura e estados](docs/arquitetura.md)
- [Laboratórios e limites](docs/visualizacao.md)
- [Testes e validação](docs/validacao.md)
- [Benchmarks reais](docs/experimentos.md)
- [Critério acadêmico consultado e TODOs](docs/padrao-academico.md)

## Referências

- KLEINBERG, Jon; TARDOS, Éva. *Algorithm Design*. 1. ed. Pearson/Addison-Wesley,
  2005 (© 2006). [Página da editora](https://www.pearson.com/en-us/subject-catalog/p/Kleinberg-Algorithm-Design/P200000003259?view=educator).
- WAYNE, Kevin. [Dynamic Programming I — slides de apoio a Kleinberg e Tardos](https://www.cs.princeton.edu/~wayne/kleinberg-tardos/pdf/06DynamicProgrammingI.pdf).
- Material da disciplina: **TODO: inserir o link autorizado do material/FigJam
  efetivamente utilizado pela turma**.
- [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/docs/)
  e [Vite](https://vite.dev/guide/static-deploy.html).
- [Acorn](https://github.com/acornjs/acorn), [Monaco Editor](https://microsoft.github.io/monaco-editor/)
  e [Lucide React](https://lucide.dev/guide/react).
- [Vitest](https://vitest.dev/guide/) e [GitHub Pages — workflows oficiais](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
