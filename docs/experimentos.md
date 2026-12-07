# Experimentos de desempenho e validação independente

## Objetivo e metodologia

Medir o comportamento das implementações estudadas em entradas reproduzíveis,
separando algoritmo puro, instrumentação e renderização. As medições abaixo são
da etapa 5 e foram preservadas nesta entrega, sem inventar novos resultados.

O comando `npm run benchmark` executa `benchmarks/algorithms.bench.ts` com uma
configuração Vitest separada da suíte normal. Usa seed `3235782694`
(`0xc0de2026`), 5 aquecimentos e 21 repetições por tamanho.
A geração das entradas e o aquecimento ficam fora da região cronometrada.
O relógio `performance.now()` envolve apenas a chamada ao algoritmo; alocações
da saída fazem parte do trabalho. Não há callback de eventos, UI ou animação.

No alinhamento, números inteiros representam IDs de tokens sintéticos; são duas
sequências do mesmo comprimento, com valores de 0 a 7. Na LIS, os números são
gerados em uma faixa proporcional ao tamanho; podem existir repetições. Isso
exercita os algoritmos genéricos sem confundir seu custo com parsing de JavaScript.

## Ambiente registrado

- Execução UTC: `2026-12-07T17:07:48.654Z`.
- Node: `v26.7.0`.
- Sistema: `darwin 27.0.0`, arquitetura `arm64`.
- CPU: Apple M5, 10 processadores lógicos.
- RAM: 17179869184 bytes.
- Não houve controle explícito de GC, frequência de CPU ou carga concorrente.

## Resultados reais

No alinhamento, tamanho n significa n×n elementos; estados incluem as bordas.
A coluna comparações se refere apenas às decisões do preenchimento interno,
excluindo comparações adicionais do backtracking. Na LIS, são os pares j<i.
As contagens são dimensões exatas dos laços, não contadores cronometrados.

| Algoritmo | Tamanho | Estados | Comparações de preenchimento | Mediana ms | Mínimo ms | Máximo ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sequence Alignment | 25 | 676 | 625 | 0.037333 | 0.035375 | 0.046625 |
| Sequence Alignment | 50 | 2601 | 2500 | 0.019917 | 0.019416 | 0.289584 |
| Sequence Alignment | 100 | 10201 | 10000 | 0.078666 | 0.071125 | 0.319416 |
| Sequence Alignment | 200 | 40401 | 40000 | 0.285708 | 0.165167 | 0.353583 |
| Sequence Alignment | 400 | 160801 | 160000 | 0.639333 | 0.610125 | 0.981292 |
| LIS | 10 | 10 | 45 | 0.002250 | 0.002083 | 0.005208 |
| LIS | 25 | 25 | 300 | 0.007166 | 0.006958 | 0.014291 |
| LIS | 50 | 50 | 1225 | 0.003875 | 0.002916 | 0.033166 |
| LIS | 100 | 100 | 4950 | 0.009875 | 0.009750 | 0.015625 |
| LIS | 200 | 200 | 19900 | 0.036750 | 0.036375 | 0.045250 |
| LIS | 400 | 400 | 79800 | 0.128625 | 0.106000 | 0.160750 |

As amostras individuais e os metadados completos estão em
[algorithms.json](../benchmarks/results/algorithms.json); a tabela pode ser
reutilizada a partir de [algorithms.csv](../benchmarks/results/algorithms.csv).

## Interpretação e limites

O número de células internas do alinhamento é n×m. Na LIS, o total de comparações
é n(n−1)/2. Esses fatos decorrem dos laços, não da inclinação de um gráfico de tempo.
Os valores medidos incluem alocação e efeitos do runtime. JIT pode fazer um tamanho
pequeno posterior ser mais rápido que um anterior, mesmo após os aquecimentos.
A tabela não é um teste de escalabilidade universal nem uma prova assintótica.

A mediana reduz a influência de algumas variações, mas 21 repetições e uma única
máquina não caracterizam todos os ambientes. Resultados do navegador incluem
outros custos: parsing, cópias entre workers, instrumentação, React e DOM. Os
laboratórios identificam duração instrumentada separadamente da animação.

## Como reproduzir

```sh
npm ci
npm run benchmark
```

A execução atualiza `benchmarks/results/algorithms.json` e `.csv`; diferenças de
tempo entre máquinas são esperadas. A variável opcional `CODETRACE_BENCHMARK_OUTPUT`
permite escolher outro diretório. Não há threshold de desempenho para aprovação.
A configuração de Node do benchmark também é verificada por `npm run build`.

## Validação de corretude

A suíte `npm test` tem 140 testes em oito arquivos. A etapa 5 acrescentou:

- 180 casos de alinhamento com seed fixa, comparados à enumeração de caminhos por
  força bruta, com invariantes de custo, reconstrução, caminho e índices.
- 200 sequências LIS com seed fixa, comparadas à enumeração de subsequências,
  verificando crescimento estrito, predecessores válidos e ausência de ciclos.
- Busca independente no espaço das 120 permutações de cinco funções, usando
  somente remoção/reinserção para confirmar o mínimo de movimentos.
- Casos de gaps fracionários, limites, cenários integrados e apresentação.

Essas referências ficam apenas nos testes. Não foram adicionados algoritmos de
produção além de Sequence Alignment e LIS. Consulte [Validação](validacao.md) para
os fluxos de navegador, escopo da auditoria e limitações conhecidas. Não foi medido
percentual de cobertura de código.
