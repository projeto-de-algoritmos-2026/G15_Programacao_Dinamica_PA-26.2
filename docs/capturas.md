# Capturas reais da aplicação

As imagens em `assets/screenshots/` foram produzidas diretamente do build
compilado do CodeTrace, executado com `npm run preview` no Chrome headless, sob
`/G15_Programacao_Dinamica_PA-26.2/`. Viewport-base: 1440 × 1000, device scale 1.
A captura principal inclui a página; as demais enquadram áreas reais completas
para evitar cortes nos painéis, sem alterar conteúdo ou desenhar elementos.

As imagens não são mockups ou imagens geradas. Os códigos são exemplos locais,
sem dados pessoais. A captura aguarda os dois editores, as fontes e a conclusão da
análise. As métricas e decisões são retornadas pelos algoritmos reais. As áreas
capturadas e seus caminhos são:

| Arquivo | Área e estado |
| --- | --- |
| `overview.png` | Fluxo simplificado em três passos, exemplo analisado e funções com mudanças |
| `code-comparison.png` | Aba O que mudou, função total importada, quatro operações |
| `sequence-alignment.png` | Subtotal, 143 eventos de preenchimento, célula D[10][10] = 3 |
| `alignment-backtracking.png` | Subtotal, reconstrução final pelo caminho ótimo e alinhamento |
| `lis-visualization.png` | Orientação padrão do motor, resultado final L/predecessores/LIS |
| `movement-graph.png` | Ordem das funções com subtotal selecionada e contadores de adições/remoções |

## Reprodução

Para a visão geral e os laboratórios, clique em **Testar com um exemplo**.
A comparação é executada automaticamente. O resultado tem subtotal modificada e candidata a
movimento, hasStock/label na LIS, shipping adicionada e legacyCoupon removida.

A captura de diff utiliza importação manual dos trechos abaixo para mostrar as
quatro operações na mesma função. Esse cenário não acrescenta uma funcionalidade
ou um quinto exemplo ao produto; os dois editores já aceitam código manual.

Original, `total.original.js`:

```js
function total(a) { const fee = 2; return a + fee; }
```

Modificada, `total.modificado.js`:

```js
function total(a) { return a * 3 + 1; }
```

Depois de analisar, selecione **O que mudou**. Na captura, matches,
inserções, remoções e substituições são operações calculadas pelo projeto.

Para a célula intermediária de subtotal, volte ao cenário Apresentação, abra
**Entender os algoritmos (opcional)** e selecione a função subtotal no Sequence Alignment Lab. A ordem é
origem, primeira coluna, primeira linha e interior por linhas. A célula D[10][10]
corresponde à comparação de `10` com `12`: diagonal 3, remoção 4, inserção 4.
O backtracking final tem 11 matches e uma substituição de custo 3.

As capturas de visão geral, comparação e ordem refletem o fluxo simplificado.
As três capturas de laboratório conservam as mesmas visualizações dos algoritmos.

Para LIS, mantenha a orientação padrão. A sequência `[2,0,1]` retorna L `[1,1,2]`,
predecessores `[-1,-1,1]` e índices `[1,2]`, mantendo hasStock/label. O mínimo é
`3 − 2 = 1`. Selecione subtotal no grafo para destacar sua conexão e seus códigos.

As imagens devem ser recapturadas se os cenários, a identidade visual ou as
operações exibidas forem alterados. Seus caminhos no README são relativos ao
repositório; nenhum arquivo pessoal do ambiente é necessário para abri-las.
