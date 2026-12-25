# Dez melhorias ao site — design

Pedido pelo Francisco a 25 dez 2026 ("avança com todas as ideias"). Uma base comum e cinco partes independentes.

## O que muda para quem usa o site
1. **Próxima semana com carros.** A classe só se sabe quando a corrida começa, mas a pista já se conhece: o guia mostra os 3 melhores
   Gr.3 e Gr.4 dessa pista. As semanas seguintes ficam separadas (hoje "Next week" junta duas).
2. **Alternativas ao carro dominante.** Quando a corrida mostra menos de 5 carros, uma lista "Alternativas" completa até 5, com a tração.
3. **Diferença em segundos por volta**, com a percentagem em segundo plano.
4. **Carros novos na página BoP**, incluindo versões que só trouxeram carros (1.67, 1.70).
5. **Segunda tentativa de publicação** quando o GitHub Pages falha.
6. **História do meta** (`meta/`): quem fez as voltas do top 100, mês a mês, em Gr.3 e Gr.4.
7. **Risco de nerf** (na mesma página): carros com 10 % ou mais das voltas do top 100 desde a última BoP, com o historial. É um risco
   medido em poucas atualizações, nunca uma previsão.
8. **World Series por marca** (`series/`): posição de cada marca em cada pista da Manufacturers Cup. Calendário em `data/series.toml`.
9. **Comparador online** (`compare/`): a app React de `web/`, publicada com o site e a ler os JSON estáticos em vez da API.
10. **Páginas em português** (`pt/…`) pré-renderizadas, com `hreflang`.

## Regras comuns
- Python só com a stdlib no pipeline (ADR 1); JS sem dependências no site; tudo o que é interpolado passa por `html\`…\``.
- Todos os textos em EN e PT (PT de Portugal, "tu", sem jargão); a página diz sempre o que é medido e o que é estimativa.
- Roxo só para "mais rápido"; verde ganhou, âmbar perdeu. Contraste AA, alvos de 44 px, 320 px sem scroll lateral.
- Um passo novo que falhe não pode travar a atualização diária: fica o ficheiro anterior e sai um `warning:`.
- A API .NET e o seu contrato não mudam; os campos novos nos JSON são aditivos.

## Contratos de dados
`tracks.json` → `groups[g].lap_ms`: volta de referência (ms) do evento mais recente dessa pista e classe; ausente sem eventos.

`week.json`
```
weeks: [{label:"this", races}, {label:"next", start:"2026-12-28", races}, {label:"after", start:"2027-01-04", races}]   # "after" só quando existe
race (kind "tbd"): by_class: {"gr3": [pick ×3], "gr4": [pick ×3]}                 # ausente se a pista não for conhecida
race (kind "bop"): lap_ms?, cars: [pick], alternatives: [pick]                    # alternatives só quando len(cars) < 5
                   board?: [{id, name, share}]                                    # todos os carros da leaderboard desta semana; id null se desconhecido
pick: {id, name, tier, source: "live"|"real"|"estimate", laps, share?, drivetrain, gap_s?, why?}
```
`gap_s`: segundos por volta para a referência, ausente quando não há medição (estimativas, dados antigos).

`index.json` → `new_cars: [{version, date, groups: {gr3: [{id, name}]}}]`, mais recente primeiro. Um carro é novo quando a primeira versão
dele é posterior à primeira versão conhecida da classe. `updates` não muda: continua a ter só versões que alteraram a BoP.

`meta.json` (novo, `gt7bop insights`)
```
{generated, groups: {gr3: {races, since, leaders, months: [{month:"2026-12", races, partial, bop:["1.73"], cars:[{id, name, share}]}]}},
 nerf: {threshold: 10, updates, cases, slower, all_cases, all_slower, watch: {since:"1.73", date, groups: {gr3: {races, cars:[{id, name, share}]}}}}}
```
`id` é null quando o carro da leaderboard ainda não está nos nossos dados. `share`: % das voltas do top 100. `months` do mais recente para o mais antigo; `cars` até 5, por `share`. `leaders`: líderes mensais diferentes.

`series.json` (novo, `gt7bop insights`)
```
{generated, season, rounds:[{n, date, track, track_id, set, races}], best_of: 5,
 makers:[{maker, pos, avg, rounds:[{id, name, pos, tier, real}]}]}
```
`makers[].rounds[].pos`: posição da marca nessa pista (melhor carro de cada marca); `avg`: média das 5 melhores.

## Fora
Azure, Ask the Radar, Angular, Spring Boot e consumos medidos (já no roadmap); calculadora de tempos; mudar o cálculo do ranking.
