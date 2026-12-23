# Design profissional — design

Aprovado pelo Francisco a 23 dez 2026, sobre uma maqueta clicável com dados reais.

## Porquê
O site parecia amador: o tema (a BoP) estava no fundo do início, o ranking não tinha um único número, a página do carro
escondia quase tudo em "+", e o roxo queria dizer "mais rápido" e também "menu ativo".

## Objetivo
- **Início:** abre com o que a última BoP fez, num mapa de peso × potência por classe. Cada marca é um carro, o traço mostra
  de onde veio. Depois as Daily Races, os líderes de cada classe e a corrida de arranque.
- **Ranking:** tabela com nível, origem, potência, peso, PS/t, 0–1000 m e última BoP.
- **Carro:** seis números no topo, tudo aberto, alterações em colunas por tipo de pista.
- **BoP:** barras divergentes, mais lentos à esquerda e mais rápidos à direita.
- **Esta semana, Pistas, Arranque, Ajuda:** o mesmo sistema, sem espaço morto em ecrãs largos.

## Sistema
- Archivo, títulos e números condensados (74–88 %), texto em largura normal, 18 px de base.
- Escuro por omissão, claro nas definições. Roxo só para "mais rápido" (S / P1); ativo e foco são neutros.
- Verde = ganhou, âmbar = perdeu, azul = misto; sempre com forma ou sinal, nunca só cor.

## Dados
`index.json` ganha, por carro, `bop` (`{h|m|l: [PS, kg]}`) e `last_change.d` (o que a última BoP somou em cada tipo de pista
que mudou). O mapa usa a última versão que mudou a classe e o tipo de pista onde mais carros mudaram: a 1.72 não mexeu
na Gr.4 em pistas médias (só rápidas e lentas), e com valores de pista média pareceria que nada mudou.

## Fora
Fotos maiores (as oficiais têm 320×180), imagens de partilha, o comparador React (`web/`), mapa por versão antiga.

## Abordagens
1. **Mapa peso × potência (escolhida):** mostra a BoP inteira de uma vez, com dados que já temos.
2. Só refrescar cores e espaços: barato, mas o ranking continuava vazio e a BoP escondida.
3. Biblioteca de gráficos ou framework: peso e dependências para um gráfico de pontos que cabe num módulo pequeno.
