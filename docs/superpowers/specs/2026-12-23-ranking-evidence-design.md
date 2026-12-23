# Mais ritmo real no ranking — design

Aprovado pelo Francisco a 23 dez 2026 (duas regras; ver "Diferença face ao aprovado").

## Porquê
Só 15 das 372 posições do site vinham de ritmo real; o resto era estimativa. As 118 corridas guardadas chegam para mais.

## Regras
1. **BoP por tipo de pista:** uma alteração só envelhece as corridas do tipo de pista que mudou.
2. **Corridas com BoP antiga contam menos:** uma pista onde o carro só correu antes da alteração vale 0,4 de uma pista
   (o peso que as voltas dela já tinham). Ritmo real continua a pedir o equivalente a 2 pistas.
3. **A origem di-lo:** "Ritmo real, 3 pistas (2 com BoP antiga)" no site, no pré-render e nas imagens de partilha (campo `old_bop`).
4. **Backtest:** nova medida, a parte do top 100 feita pelos 5 carros mais bem colocados antes da corrida.

## Diferença face ao aprovado
A proposta contava cada pista antiga como uma pista inteira (68 posições). No backtest oficial isso piorava a ordem de forma
clara (ρ 0,217 → 0,162). Com 0,4 ficam 41 posições, o mesmo ganho no top 100 e uma descida de ρ dentro da margem. Números no ADR 2.

## Fora
Recolha do arquivo antigo (precisa de autorização do autor do gtsh-rank), correção por potência/peso, modelo novo.
As posições publicadas só mudam na atualização de dados seguinte.
