# Os carros como marca — design

Aprovado pelo Francisco a 28 dez 2026, sobre a maqueta clicável `2026-12-28-car-marks-mockup.html` (dados de 27 dez; as fotos vêm do
site online, nunca do repositório, ADR 6).

## Porquê
O site parecia um dashboard qualquer: quase preto, painéis arredondados, filas de cartões e um gráfico de pontos. Nada ali só
podia ser do GT7.

## A regra
As fotos oficiais apontam todas para a esquerda. O carro passa a ser a marca nos gráficos e **esquerda é sempre mais rápido**.
A cores = posição por voltas reais; a cinzento = a nossa estimativa (sempre com a palavra ou um asterisco ao lado, nunca só cor).

## Objetivo
- **Início:** abre com um facto da semana ("99 of the top 100 at Red Bull Ring drive the Atenza") e uma imagem por piloto do top 100.
  Se a BoP equilibrasse, via-se mistura. Enquanto nenhuma corrida tem 100 voltas (primeiros dias), o título é "This week's Daily Races"
  e cada corrida mostra as três melhores apostas.
- **Linha de partida:** ao fazer scroll, a última BoP é aplicada. Os carros saem juntos à mesma velocidade e cada um para onde a sua
  mudança em PS/t acaba; só aí aparece o valor. A secção fixa mostra os carros que cabem, sempre os que mais mudaram. Com movimento
  reduzido ou menos de 600 px de altura é uma secção normal, já no resultado final.
- **Ranking:** uma pista por carro, à distância real da pontuação (ou do tempo aos 1000 m). As classes são os próprios botões.
- **BoP:** barras invertidas, mais rápidos à esquerda. O mapa peso × potência sai do início e fica na página da versão, para as
  classes em que essa versão é a mais recente (o índice só guarda a última alteração de cada carro).
- **Arranque:** corre para a esquerda, sem espelhar as fotos.
- **Restantes páginas e comparador:** o mesmo sistema.

## Sistema
- Fundo cinzento-asfalto (`#414345`), para os carros pretos se verem; tema claro cinzento-betão (`#d6d8d9`), para os brancos se verem.
- Sem caixas: uma linha grossa separa, não um painel. Archivo largo (112 %) nos títulos; as páginas usam a largura toda até 1720 px.
- Verde, âmbar, azul e roxo mantêm o significado de 23 dez.

## Corrigido face à maqueta
O tempo da corrida é a mediana das 20 voltas mais rápidas, não a melhor volta, e as diferenças são face a ela. A maqueta dizia
"best lap" e "off the best".

## Fora
Nome do Suzuki VGT Gr.3 na leaderboard (aparece sem foto nem ligação), mapa por versão antiga, fotos nas imagens de partilha.

## Abordagens
1. **O carro como marca (escolhida):** usa o que só este site tem, 123 fotos no mesmo ângulo.
2. Mudar só cores e tipos: continuava a parecer um dashboard.
3. Site-filme com vídeo e biblioteca de scroll: não serve a quem volta todas as semanas para ver números.
