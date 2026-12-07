# CodeTrace

## Integrantes

| Matrícula | Aluno |
| --- | --- |
| 241025891 | Ana Beatriz Souza Araujo |
| 241032519 | Gustavo Gomes Fornaciari |

## Vídeo

[Video do Jogo](https://youtu.be/vTRbAEo-C_w)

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
