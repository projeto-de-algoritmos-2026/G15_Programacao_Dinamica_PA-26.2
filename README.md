# CodeTrace

Projeto de Algoritmos - Universidade de Brasília (UnB).

Grupo 15 - Programação Dinâmica - 2026.2.

## Integrantes

| Matrícula | Aluno |
| --- | --- |
| TODO | Informar os nomes completos e as matrículas dos integrantes |

## O que faz

Compara duas versões de código JavaScript e mostra funções adicionadas, removidas,
alteradas e uma explicação mínima para mudanças de ordem. Uma função pode mudar
por dentro e de posição ao mesmo tempo. O código é processado no navegador.

## Executar localmente

Utilize Node.js 26.7.0, conforme `.nvmrc`.

```sh
npm ci
npm run dev
```

Abra a URL **Local** mostrada no terminal, normalmente `http://localhost:5173/`.

1. Cole os códigos em **Antes** e **Depois**, ou use **Abrir .js**.
2. Clique em **Comparar versões**. Para testar sem preparar código, clique em
   **Testar com um exemplo**, que carrega e compara automaticamente.
3. Escolha uma função em **Veja o resultado**. **O que mudou** destaca alterações;
   **Ordem das funções** mostra a reorganização.

Abra **Entender os algoritmos (opcional)** para acompanhar os passos do alinhamento
e da LIS. **Mais opções** contém outros exemplos, o modo módulo ES, inversão e limpeza.

## Onde usamos programação dinâmica

- **Sequence Alignment**, em `src/algorithms/sequenceAlignment.ts`: compara os tokens
  de funções com o mesmo nome. Preenche uma matriz com o menor custo de alinhar cada
  par de prefixos e reconstrói um alinhamento ótimo. Considera igualdade, substituição,
  inserção e remoção. Custos padrão: igualdade 0, substituição 3 e gap 2. Tempo e espaço
  O(nm), para n e m tokens. A recorrência está comentada no arquivo.
- **Longest Increasing Subsequence (LIS)**, em `src/algorithms/lis.ts`: encontra a
  maior subsequência crescente das posições das funções correspondentes. Para cada
  posição i, testa posições anteriores j com valor menor e guarda o melhor comprimento
  e o predecessor. Tempo O(k²) e espaço O(k), para k funções correspondentes.
  Manter uma LIS permite explicar a ordem com k menos o comprimento da LIS movimentos,
  considerando um movimento como remover e reinserir uma função.
- **Integração**, em `src/core/analyzer.ts`: usa Acorn para extrair funções, relaciona
  nomes únicos e executa os dois algoritmos. Acorn faz parsing; ele não implementa os
  algoritmos de programação dinâmica do projeto.

No exemplo pronto, `subtotal` muda de `qty * 10` para `qty * 12` e muda de posição.
Entre as correspondentes, a sequência `[2, 0, 1]` tem LIS `[0, 1]`: duas funções
mantêm a ordem relativa, e o mínimo é `3 - 2 = 1` movimento.

## Verificações

```sh
npm test
npm run build
npm run lint
```

Para testar o build localmente: `npm run preview`. A configuração de integração
contínua executa testes, lint e build, sem publicar o site.

## Limites

Suporta declarações nomeadas no nível principal, como `function calcular() {}`.
Métodos e funções de seta não são comparados como unidades independentes. Espaços e
comentários são ignorados na comparação de tokens; identificadores, operadores e
literais são preservados. Nomes duplicados e erros sintáticos são informados.

A análise não garante equivalência de comportamento nem reconstrói o histórico real
de edição. Podem existir vários alinhamentos ou conjuntos mínimos de movimentos.
O processamento aceita até 100 mil caracteres por versão, 500 funções no total e
2 milhões de células de alinhamento; arquivos importados têm limite de 100 mil bytes.

## Vídeo

TODO: inserir o link da apresentação gravada.
