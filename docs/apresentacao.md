# Roteiro de apresentação

Use os tópicos como apoio e converse a partir da aplicação. Não há duração
obrigatória presumida. Antes de apresentar, preencher os integrantes e o vídeo
no README e conferir o formato solicitado pela turma.

## Preparação

1. Executar `npm ci`, `npm test`, `npm run build` e `npm run preview`, ou abrir o
   Pages somente depois de o deploy ter sido aprovado e verificado.
2. Abrir a URL exibida pelo preview com o prefixo do repositório; deixar o navegador
   em uma resolução desktop e os dois editores visíveis.
3. Usar **Testar com um exemplo** para carregar o cenário de apresentação. Ele é pequeno
   e dispensa edição manual. Ter as [capturas](capturas.md) como apoio, sem usá-las
   para afirmar que uma execução ao vivo ocorreu se houver falha de ambiente.

## Introdução

- Apresentar os integrantes reais do grupo 15 e o nome CodeTrace.
- Partir de uma situação concreta: uma função muda de lugar e também tem uma
  expressão alterada. Um diff por linhas pode misturar os dois efeitos.
- Explicar a proposta: relacionar funções por nome, comparar conteúdo por tokens e
  estudar a organização por programação dinâmica. Não é análise semântica completa.

## Demonstração prática

1. Clicar **Testar com um exemplo**; a comparação é automática.
2. Mostrar os códigos: legacyCoupon sai, shipping entra, subtotal passa de
   `qty * 10` para `qty * 12`; hasStock e label preservam seus tokens.
3. Mostrar os contadores: uma adicionada, uma removida, uma alterada e um
   movimento mínimo. Em **Detalhes da comparação**, há quatro funções em cada
   versão e duas com mesmo conteúdo. Alteração e movimento podem se sobrepor.
4. Selecionar subtotal. Ela tem as duas classificações: modificada e reordenada.
5. Abrir **O que mudou** e observar a substituição de 10 por 12.
   Similaridade lexical não significa segurança, equivalência semântica ou ausência de bugs.

## Sequence Alignment

1. Abrir **Entender os algoritmos (opcional) → Sequence Alignment Lab**, mantendo subtotal.
2. Explicar: D[i][j] é o menor custo de alinhar os dois prefixos de tokens.
3. Apresentar match 0, mismatch 3 e gap 2; explicar origem e bordas.
4. Abrir **Subproblemas, recorrência e complexidade**. Relacionar as três opções:
   diagonal, remoção e inserção. Cada célula usa soluções de prefixos menores.
5. Usar **Avançar um passo**, **Iniciar/Continuar**, **Pausar** e velocidade.
   A ordem é origem, primeira coluna, primeira linha e interior por linhas.
6. Selecionar uma célula processada para ver candidatos numéricos. Para os literais
   da demonstração, D[10][10] escolhe 3 contra duas alternativas de custo 4.
7. Clicar **Iniciar backtracking**, avançar alguns passos e depois **Resultado final**.
   O caminho é percorrido de (12,12) para (0,0). O resultado tem 11 matches,
   uma substituição e custo ótimo 3.
8. Explicar tempo e espaço O(nm), onde n/m são números de tokens. A matriz completa
   é conservada para visualizar; o backtracking visita no máximo n+m movimentos.

Se houver tempo, alterar mismatch/gap e restaurar padrões. Informar antes que os
custos são apenas do laboratório: não mudam a análise principal. Não é necessário
percorrer todas as células durante a apresentação.

## LIS e movimentos

1. Abrir **LIS Lab** na orientação padrão do motor.
2. Mostrar as correspondentes em ordem original: subtotal, hasStock, label; e na
   nova ordem: hasStock, label, subtotal. Adições/remoções não entram na sequência.
3. Converter cada nome original para sua posição nova: `[2,0,1]`, base 0.
4. Explicar L[i]: melhor subsequência crescente terminada em i. Base L=1 e
   predecessor=−1. Comparar somente j<i com valor menor; melhorar apenas quando o
   candidato cresce o comprimento. Usar alguns passos, inclusive sem atualização.
5. Ir ao resultado final: L `[1,1,2]`, predecessores `[-1,-1,1]`, índices `[1,2]`.
   A reconstrução segue `2 → 1 → −1`, mantendo hasStock/label.
6. Mostrar as setas de predecessores e selecionar subtotal no grafo. A conexão
   tracejada identifica uma candidata a movimento; M indica conteúdo modificado.
7. Explicar o mínimo: as funções não movidas precisam conservar a ordem e formam
   uma subsequência crescente; mantendo uma LIS, as demais podem ser reinseridas
   uma vez. Aqui, `3 − 2 = 1`. Em outros exemplos podem existir várias LIS ótimas.
8. Apresentar O(k²) tempo e O(k) memória auxiliar para k correspondentes. Registrar
   eventos para animação pode acrescentar O(k²) de memória; não confundir os custos.

O seletor de orientação inversa demonstra a nova ordem em posições originais.
Ele tem o mesmo comprimento ótimo, mas os desempates podem selecionar outros
nomes. Para evitar confusão na demonstração inicial, manter a orientação do motor.

## Exemplos complementares

- **Refatoração:** mostrar que indentação e comentários não criam alterações de
  tokens, enquanto a inclusão de quantity modifica calculateTotal.
- **Reordenação:** conteúdo preservado, um movimento mínimo e similaridade 100%
  entre as correspondentes. Isso não é uma promessa de equivalência semântica.
- **Alterações combinadas:** exemplo mais extenso com todas as categorias e
  calculateTotal modificada/reordenada; usar como fechamento se for útil.

Opcionalmente, mostrar **Experimentar reorganização** com Subir/Descer e Restaurar
ordem analisada. Deixar explícito que a cópia não muda os editores.

## Encerramento

- Retomar a complementaridade: Sequence Alignment explica o conteúdo; LIS explica
  uma reorganização mínima das funções correspondentes.
- Citar os 140 testes aprovados e as referências independentes por força bruta e
  enumeração; os benchmarks são medições finitas, não provas de complexidade.
- Comentar os limites: JavaScript, declarações nomeadas no nível superior,
  correspondência por nome, regiões externas não comparadas, limites quadráticos
  e ausência de inferência semântica/histórica.
- Mostrar o README, a documentação e o estado real do deploy. Se Pages não estiver
  publicado, usar o preview e dizer isso claramente.
- Concluir com o caso de revisão: distinguir conteúdo alterado de organização
  ajuda a explicar as diferenças entre duas versões sem atribuir uma história não observada.

## Antes de gravar ou entregar

- TODO: confirmar nomes e matrículas de todos os integrantes.
- TODO: confirmar exigências da turma e inserir o link autorizado do material/FigJam.
- TODO: gravar e acrescentar o link real do vídeo ao README.
- TODO: habilitar/enviar/verificar Pages conforme [Publicação](publicacao.md).
