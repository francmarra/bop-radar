# Drag race — design

Aprovado pelo Francisco a 23 dez 2026.

## Porquê
A BoP são números numa tabela. Uma corrida de 1000 m entre carros, ou entre um carro e ele próprio noutra versão,
mostra em 20 segundos o que mudou. É também o primeiro comparador do site estático.

## Objetivo
- Página `drag/`: 2 a 4 carros da mesma classe, cada um com a versão de BoP escolhida, em tempo real.
- O link guarda a corrida: `drag/?cars=296-gt3-23,296-gt3-23@1.72` (sem `@` = BoP atual).
- Resultado: tempo, diferença em segundos e metros atrás quando o primeiro cruza a meta.
- Botão na página do carro (contra a sua BoP anterior, se houver). EN/PT, teclado, telemóvel, `prefers-reduced-motion`.

## Fora
Som, 3D, corridas entre classes, escolha do tipo de pista (usa a BoP das pistas médias, como a secção "Em reta").

## Dados e cálculo
Tempos de 0–400 m e 0–1000 m do GT ENG!NE, já em `site/data/cars/*.json` para todas as versões. Sem dados novos.
Entre os pontos: `v = V(1 − e^(−t/T))`, com T por bisseção; passa exatamente nos dois tempos. Nos 100–150 km/h falha
9 % na mediana (25 % no percentil 90), por isso não se mostra velocidade e a página diz que a curva é calculada.
A página diz também que ganhar em reta não é ganhar em pista.

## Abordagens
1. **Corrida em reta (escolhida):** dados completos, estático, partilhável.
2. Prever carros em pistas nunca corridas: mais útil, mas falta o backfill do gtsh-rank.
3. Perguntas a uma IA: precisa de servidor, chave e custo por pergunta.
Curva: a lei de potência `x = 400(t/a)^k` é mais simples, mas falha 41 % nos 100–150 km/h; ficou a exponencial.

## Peças
- `site/js/drag.js`: cálculo e leitura/escrita do link, sem DOM. Testes em `tests/js/drag.test.mjs`.
- `site/js/pages/drag.js`: página. IDs e versões do link só são usados se existirem nos dados.
- Rota, menu, textos, estilos, página do carro, início, `render.py` (pré-render e sitemap).
