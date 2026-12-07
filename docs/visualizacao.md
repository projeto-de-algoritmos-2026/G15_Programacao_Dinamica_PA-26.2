# Visualização interativa dos algoritmos

A seção **Entender os algoritmos (opcional)**, recolhida por padrão no resultado,
usa exclusivamente as funções e os tokens extraídos da análise
atual. A interface convencional permanece disponível e o laboratório não edita
seus resultados nem os códigos dos editores.

## Contratos e execução

- `types/visualization.ts`: eventos e resultados instrumentados, limites e tamanhos
  de página. Eventos contêm valores escalares e nenhuma cópia completa da matriz.
- `sequenceAlignment(..., equals?, onStep?)`: callback opcional por célula.
- `longestIncreasingSubsequence(values, onStep?)`: callback por inicialização,
  comparação, escolha do final e visita de reconstrução.
- `algorithms/execution.ts`: executa os algoritmos reais, registra os eventos
  permitidos e mede duração com `performance.now()`. Na LIS, conta comparações e
  atualizações mesmo quando o armazenamento do registro é desabilitado.
- `core/lab.worker.ts`: executa alinhamentos experimentais fora da thread da UI.
  Recusa mais de dois milhões de células e custos fora dos inteiros selecionáveis
  de 0 a 20. Match permanece em zero.
- `useAlgorithmPlayback`: centraliza temporização, pausa, avanço, retrocesso,
  reinício, fim, navegação de fase e velocidade. O dataset tem uma chave própria;
  trocar função, parâmetros, ordem ou orientação desmonta a reprodução anterior.
  O cleanup cancela o temporizador ou termina o worker pendente.

As matrizes retornadas são as do algoritmo. O preenchimento segue a ordem origem,
primeira coluna, primeira linha e interior por linhas. Os estados anteriores usados
na decisão são destacados. Células de contorno mostram sua inicialização. Empates
mantêm a preferência diagonal, remoção e inserção. O caminho não é recalculado:
a reconstrução reverte a lista de pontos e apresenta o sufixo já encontrado das
operações, conservando a ordem final do alinhamento.

A LIS começa com todos os L iguais a 1 e predecessores iguais a −1. Os índices
são base 0. Cada comparação registra condição de crescimento, candidato, estado
anterior, atualização (ou preservação) e predecessor. Os eventos de reconstrução
seguem os predecessores reais até −1.

## Duas orientações da LIS

O motor percorre os nomes na ordem original e utiliza suas posições na ordem nova.
O laboratório mantém essa orientação por padrão, para reproduzir exatamente seus
vetores e desempates. Também apresenta a conversão inversa solicitada no material:
nomes na nova ordem convertidos para posições na original. Exemplo base 0:
`[a,b,c] → [b,c,a]` produz `[2,0,1]` no motor e `[1,2,0]` na conversão inversa.
As permutações têm o mesmo comprimento de LIS, mas empates podem escolher nomes
diferentes. O seletor identifica qual orientação está sendo executada.

O editor experimental usa uma cópia da ordem posterior, com botões subir/descer,
restaurar ordem original/analisada, inverter e embaralhar. Cada alteração executa
novamente a LIS. Adicionadas e removidas aparecem separadamente no grafo.

## Métricas e limites

Duração = diferença de relógio em torno do algoritmo instrumentado, incluindo
callbacks e registro. Não inclui animação nem renderização. O relógio do navegador
pode registrar zero em execuções muito curtas; isso é identificado na interface.
Contagens de operações vêm do alinhamento; comparações e atualizações da LIS são
contadas nos callbacks reais. Totais finais são distintos do progresso da reprodução.

Animação de alinhamento limitada a 2.500 células. Acima disso, executa sem registro
por célula e preserva matriz/caminho final. Animação da LIS limitada a 80 elementos;
acima disso, preserva resultado e contadores, sem armazenar seus eventos quadráticos.

A renderização usa até 256 células de matriz, 30 índices de LIS, 20 funções por
coluna do grafo e 80 operações por página do diff. Todas as páginas continuam
acessíveis. Conexões para outra página são identificadas; selecionar um nó abre a
página de sua correspondente. Nomes longos no SVG têm descrição completa acessível
e detalhes selecionáveis. Cores são complementadas por texto, marcações e tracejado.

Memória do algoritmo: O(nm) para alinhamento; O(n) para LIS. Registro: O(nm) e
O(n²), respectivamente. A reprodução recompõe vetores em O(eventos visitados + n)
por quadro, com limite explícito. Não se armazena uma matriz por etapa.

## Limitações e próximos passos

Não há aplicação dos custos experimentais à análise geral, drag and drop ou
animação contínua das curvas SVG; os botões e o destaque das conexões atendem à
exploração. A matriz e o grafo são paginados. O projeto ainda emite o aviso de
chunk volumoso do Monaco. A etapa 5 validou os laboratórios, acrescentou o cenário compacto de apresentação
e reduziu o pacote do laboratório ao retirar a importação desnecessária do Acorn.
A matriz com até 16 linhas pode ser vista inteira, sem rolagem vertical interna.
A etapa 6 preparou a documentação, as capturas reais e o workflow de publicação.
A habilitação do Pages e os TODOs acadêmicos estão em `publicacao.md`. Testes em
outros navegadores e leitores de tela permanecem como limitações conhecidas. Não há inferência semântica ou de operações históricas.
