# CodeTrace

Núcleo de análise de evolução de funções JavaScript com **Sequence Alignment** e
**Longest Increasing Subsequence (LIS)**, implementados com programação dinâmica.
Esta etapa não conecta a análise à interface: a tela inicial do projeto permanece.

## Executar

```sh
npm install
npm test
npm run build
npm run lint
```

`npm run test:watch` executa o Vitest em modo contínuo. O build também verifica os
tipos de `src/` e `tests/` com TypeScript estrito.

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
- A matriz completa de alinhamento consome memória quadrática. Não há limite de
  tamanho, cancelamento ou processamento em segundo plano nesta etapa.

Os algoritmos não dependem de React, serviços externos ou IA para analisar código.
Não há autenticação, backend ou banco de dados.

## Documentação

- [Recorrências, reconstrução e desempates](docs/algoritmos.md)
- [Arquitetura, contratos e erros](docs/arquitetura.md)
- [Complexidade e prova dos movimentos mínimos](docs/complexidade.md)
