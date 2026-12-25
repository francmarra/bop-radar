/* Strings EN/PT and t(). DOM-free. */
export const I18N = {
  en: {
    home_bop: (v, b, n, m) => (b || n ? `BoP ${v} made ${[b && `${b} ${b === 1 ? "car" : "cars"} faster`, n && (b ? `${n} slower` : `${n} ${n === 1 ? "car" : "cars"} slower`)].filter(Boolean).join(" and ")}` : `BoP ${v} changed ${m} ${m === 1 ? "car" : "cars"}`),
    map_lead: (d) => `Released ${d}. Each mark is a car and the line shows where it came from. Up and to the left is better: more power, less weight.`,
    map_values: (s) => `Values for ${s.toLowerCase()}.`,
    map_alt: (g, s) => `Weight and power of every ${g} car on ${s.toLowerCase()}. The same numbers are in the ranking table.`,
    axis_power: "Power (PS)",
    axis_weight: "Weight (kg)",
    movers: (g) => `Biggest changes in ${g}`,
    movers_old: (g, now, v) => `${g} didn't change in ${now}. Its latest changes, in ${v}`,
    all_tracks: "All tracks", see_n_changes: (n) => (n === 1 ? "See the change" : `See all ${n} changes`),
    in_version: (v) => `in ${v}`,
    one_make_note: "Same car for everyone",
    ranking_h1: (g) => `${g} ranking`,
    ranking_sub: (s) => `Ordered by real lap pace in the Daily Races on ${s.toLowerCase()}. Races on an older BoP count less. Cars without enough races are placed by our estimate.`,
    ranking_sub_straight: (s) => `Ordered by time over 1000 m from a standing start, with the current BoP for ${s.toLowerCase()}.`,
    col_pos: "Pos.",
    col_car: "Car",
    col_level: "Level",
    col_source: "Source",
    col_last: "Last BoP",
    never_changed: "Never changed",
    level_x: (l) => `Level ${l}`,
    position: "Position",
    of_n: (n) => `of ${n}`,
    pp_nth: (n) => `P${n} on PP`, straight_nth: (n) => `P${n} in a straight line`,
    same: "Same",
    ctx_now: "See the current BoP",
    best_where: "Where it does best",
    tyres_fuel: "Tyres and fuel (estimate)",
    wear_is: (l) => `Tyre wear ${l}`,
    fuel_is: (l) => `Fuel use ${l}`,
    upd_h1: (v) => `BoP ${v}`,
    released: (d) => `Released ${d}.`,
    src_live: (p) => `${p}% of the top 100`,
    updates_title: "Every BoP update",
    updates_sub: "How many cars each game version made slower or faster.",
    nav_drag: "Drag race", drag_title: "Drag race", drag_lead: "1000 m from a standing start, in real time. Race different cars, or one car against its own older BoP.", drag_class: "Class", drag_version: (n) => `BoP version of the ${n}`, drag_now: "current", drag_remove: (n) => `Remove ${n}`, drag_add: "Add a car…", drag_no_more: (n) => `No other BoP version of the ${n} to race.`, drag_go: "Start", drag_skip: "Skip to result", drag_again: "Race again", drag_copy: "Copy link", drag_copied: "Link copied.", drag_win: (a, s, m, b) => `${a} wins by ${s} s, ${m} m ahead of ${b}.`, drag_tie: (a, b) => `Dead heat: ${a} and ${b}.`, drag_car: "Drag race this car", drag_note: "0–400 m and 0–1000 m times come from GT ENG!NE car specs, with the BoP for medium tracks. The positions between those points are calculated. Winning here is not winning a race: corners, tyres and slipstream are left out.",
    // more pages
    more_title: "More to explore", nav_meta: "Meta", meta_title: "Meta history", meta_card: "Which cars set the top times, month by month.", series_title: "World Series by brand", series_card: "How each brand's best car does on every Manufacturers Cup track.", compare_title: "Compare cars", compare_card: "Two to four cars side by side, at any BoP version.", drag_card: "1000 m from a standing start, in real time.",
    // weekly guide
    // BoP page
    // meta page
    // world series
    nav_rankings: "Rankings", nav_tracks: "Tracks", nav_about: "About", nav_help: "Help", nav_bop: "BoP", nav_search: "Search", settings: "Settings", close: "Close", skip: "Skip to content", theme_toggle: "Switch light/dark theme",
    loading: "Loading…", load_error: "We couldn't load the data. Check your connection and try again.", retry: "Try again", bop_explain: "BoP (Balance of Performance) is the power and weight adjustment Polyphony makes to keep race cars even.",
    no_change: "no change", search_car: "Search car or maker…", search_track: "Search track…",
    track_type: "Track type", set_h: "Fast tracks", set_m: "Medium tracks", set_l: "Slow tracks",
    set_h_long: "High-speed tracks", set_m_long: "Mid-speed tracks", set_l_long: "Low-speed tracks",
    col_pp: "Performance level (PP)", col_traits: "Strengths",
    level_S: "S: among the best", level_A: "A: strong", level_B: "B: average", level_C: "C: weaker",
    rank_note: "Position = real lap pace in Daily Races on tracks of this type, when the car appears in the leaderboards (top 1000 laps) of at least 2 of them. Tracks it only raced on an older BoP count less, so it needs more of them. Otherwise it is our estimate from BoP data (marked \"Estimate\"). Levels: S = top 10 %, A = top 35 %, B = top 70 %, C = the rest.", src_pace: (n, old) => `Real pace, ${n} ${n === 1 ? "track" : "tracks"}${old ? ` (${old === n ? "all" : old} on an older BoP)` : ""}`,
    no_match: "No cars match.", find_car: "Which car for which track?", find_car_sub: "Pick a track and a class to see the best cars, from real leaderboard times.",
    pick_track: "Choose a track", go: "Show cars", tyres: "Tyres", fuel: "Fuel", tyre_wear: "Tyre wear",
    buff: "Faster", nerf: "Slower", mixed: "Mixed", unchanged: "Unchanged", first_seen: "First appearance",
    pp_only: "PP only", bop_of: (s) => `${s} BoP`,
    rss: "Subscribe (RSS)",
    update_note: "Effect = average change in power-to-weight across the BoP sets that changed: faster above +0.25 %, slower below −0.25 %, otherwise mixed.",
    col_verdict: "Effect",
    ctx_title: (v, d) => `Performance at ${v} (${d})`, ctx_hint: "Pick a version to see how the car was at that time.",
    track_fit: "Tracks that suit it", strengths: "Strengths", weaknesses: "Weaknesses", none: "nothing stands out", estimates: "Estimates relative to the class (weight, torque, drivetrain, power).",
    specs: "Specs (medium-track BoP)", power: "Power", weight: "Weight", balance: "Balance F:R", handling: "Handling at low / high speed", notes: "Notes",
    sec_tech: "Technical details", sec_straight: "Straight line", map_title: "Track map", gte_map: "Track map (GT ENG!NE)", map_caption: (lap, car) => `Driven line of our fastest recorded lap here: ${lap} in the ${car}, measured with gt7-telemetry. Colour = speed, from yellow (slow) to green (fast); the dot marks the start line.`, order: "Order", order_pace: "Race pace", order_straight: "Straight line", straight_note: "Acceleration times from a standing start with the current BoP for that track type, from GT ENG!NE car specs. Lower is faster. Position = 0–1000 m time within the class.",
    history: "History", bop_changes: "BoP changes", col_version: "Version", col_date: "Date",
    track_record: "Leaderboard record", track_record_sub: "Daily Race results with this car (top 1000 laps per event).", gap: "Gap", events: "Events",
    tracks_title: "Tracks", tracks_sub: "Choose a layout to see which cars are fastest there.", with_data: (n) => `${n} leaderboard event${n === 1 ? "" : "s"}`, no_data: "model estimate only",
    track_cars: "Best cars", ev_model: "Estimate",
    gap_note: "Gap = median of the car's best 20 laps vs. the 20 fastest laps of the event (top 500 laps). Older events and events before the car's last BoP change count less.",
    top100: "in top 100", race_events: "Daily Race events", no_events: "No Daily Race with this class here yet — ranking is the model's estimate for this track type.",
    low: "low", medium: "medium", high: "high", neutral: "neutral", understeer: "understeer", oversteer: "oversteer",
    more_about: (x) => `More about ${x}`,
    term_bop: "BoP", term_pp: "PP", term_ps_t: "PS/t", term_balance: "weight balance", term_track_types: "track types", term_level: "level", term_estimates: "tyre wear and fuel estimates",
    help_bop: "BoP (Balance of Performance) is the power and weight adjustment Polyphony makes to keep race cars even.",
    help_pp: "Performance Points: Gran Turismo's single number for how fast a car is. Higher means faster. Within a class, BoP tries to bring every car close.",
    help_ps_t: "Horsepower per tonne of weight. Higher means stronger acceleration.",
    help_balance: "How the car's weight is split between front and rear, for example 47:53.",
    term_balance_idx: "balance index", help_balance_idx: "How many cars really compete at the top of the Daily Races (top 100 laps). 1.0 means one car sets almost every lap; 5 means the laps are spread as if five cars were equally popular. Higher means a better balanced BoP.",
    bal_update: (n, e) => `Balance in the Daily Races: ${n} effective cars (${e} ${e === 1 ? "race" : "races"})`, bal_prev: (n) => `before: ${n}`, bal_race: (n) => `Balance this week: ${n} effective cars`,
    help_track_types: "Since update 1.19 each car has three BoP settings: one for fast tracks (long straights, e.g. Monza), one for medium tracks and one for slow, twisty tracks (e.g. Tsukuba).",
    help_level: "Where the car sits in its class, based on real lap times from Daily Races on this type of track (or our estimate when there are not enough races): S = top 10 %, A = top 35 %, B = top 70 %, C = the rest.",
    help_estimates: "Tyre wear and fuel use are estimated from weight, torque, drivetrain and power.",
    measured: "Measured", m_fuel: "fuel", m_grip: "grip", per_lap: "%/lap", laps_n: (n) => `${n} lap${n === 1 ? "" : "s"}`, term_measured: "measured values",
    help_measured: "Fuel use is measured from the owner's own laps (fuel and wear x1). Grip is an indicator: how much the cornering grip fell per lap. GT7 does not report tyre wear.",


    home_title: "How did BoP change your car?", find_label: "Find your car", find_ph: "e.g. Ferrari 296", find_empty: "No car found for «{q}». Try just the maker, e.g. «Ferrari».",
    leader: (g) => `No. 1 in ${g} now`, see_ranking: "See the full ranking", leaders_title: "Fastest in each class",
    date_fmt: "Released",
    est_mark: "Estimate: little race data",
    show_all: (n) => `Show all ${n} cars`,
    bop_line: (v, d, up, down) => `${v} · ${d} · ▲ ${up} faster · ▼ ${down} slower`, why_rules: "Why these cars",
    chart_alt: (m, a, b, n) => `${m} on medium tracks went from ${a} to ${b} over ${n} game versions.`, no_changes: (v) => `No BoP changes yet since version ${v}.`,
    help_title: "Help", how_title: "How to use the site",
    step1: "Find your car: type its name or maker in the search at the top of every page.",
    step2: "Read what changed: the car page starts with a plain summary and its current numbers, then its BoP history.",
    step3: "Compare with its class: the ranking shows where each car sits.",
    glossary_title: "Words used on this site", data_title: "Where the data comes from",
    data_text: 'BoP values come from <a href="https://gt-engine.com/gt7/">GT ENG!NE</a>, which records every Gran Turismo 7 update since 1.15. This site checks for new updates every Monday.',
    privacy_text: "Visits are counted anonymously with GoatCounter: no cookies and no personal data.",
    generated: "Last updated", not_official: "This is a fan-made site, not affiliated with Polyphony Digital or Sony.",
    nav_week: "This week", week_title: "This week's Daily Races", this_week: "This week", next_week: "Next week",
    week_strip: "This week's Daily Races", one_make_label: "One-make", stale_note: (d) => `This guide may be out of date: it was last updated on ${d}.`, see_guide: "See the full guide", best_bet: "Best bet", top5: (n) => `Top ${n} car${n === 1 ? "" : "s"}`, other_class: (c) => `This race uses ${c} cars. The radar covers Gr.1–4 only.`,
    src_real: (n) => `Earlier races (${n} laps)`, src_est: "Estimate", one_make: (c) => `Everyone drives the same car: ${c}`,
    other_race: "BoP does not apply to this race. Pick any car within the PP limit.",
    tbd_race: (d) => `The class is announced when the race starts${d ? ` (${d})` : ""}.`,
    next_empty: "Next week's races aren't out yet. They usually appear mid-week.", no_track_data: "No data for this track yet.",
    copy: "Copy summary", copied: "Copied!", copy_manual: "Copy this text:", summary_best: "best", and: "and", saves_tyres: "saves tyres",
    rules_tyres: (x) => `Tyres: ${x}`, rules_fuel: (n) => `Fuel ×${n}`, rules_wear: (n) => `Tyre wear ×${n}`, race_letter: (l) => `Race ${l}`,
    term_fuel_x: "fuel multiplier", term_wear_x: "tyre wear multiplier",
    help_fuel_x: "How much faster than normal the car burns fuel in this race. ×2 means twice as fast, so you may need to save fuel or pit.",
    help_wear_x: "How much faster than normal the tyres wear out in this race. ×5 means five times faster, so cars that are gentle on tyres do better.",
    tyre_RH: "Racing Hard", tyre_RM: "Racing Medium", tyre_RS: "Racing Soft", tyre_IM: "Intermediate", tyre_W: "Heavy Wet",
    tyre_CH: "Comfort Hard", tyre_CM: "Comfort Medium", tyre_CS: "Comfort Soft", tyre_SH: "Sports Hard", tyre_SM: "Sports Medium", tyre_SS: "Sports Soft",
    img_credit: "Car images © Polyphony Digital Inc. / Sony Interactive Entertainment",
    footer_est: "Tyre wear & fuel are estimates", unofficial: "Not affiliated with Polyphony Digital",
    tr: { "straight-line speed": "straight-line speed", acceleration: "acceleration", "low-speed cornering": "low-speed cornering", "high-speed cornering": "high-speed cornering" },
    summary(b) {
      const p = [];
      const d = b.delta || {};
      if (b.changed && (d.power_ps || d.weight_kg)) {
        const bits = [d.power_ps && `${d.power_ps > 0 ? "+" : "−"}${Math.abs(d.power_ps)} PS`, d.weight_kg && `${d.weight_kg > 0 ? "+" : "−"}${Math.abs(d.weight_kg)} kg`].filter(Boolean);
        p.push(`${cap(this[b.verdict] || b.verdict)} (${bits.join(", ")}).`);
      }
      const set = this["set_" + b.best_set + "_long"].toLowerCase();
      p.push(`Ranked ${b.rank}/${b.of} (level ${b.tier}), ${b.all_rounder ? `an all-rounder with a slight edge on ${set}` : `best on ${set}`}.`);
      if (b.strengths.length) p.push(`Good at ${b.strengths.map((s) => this.tr[s]).join(", ")}.`);
      p.push(`Estimated tyre wear ${this[b.tyre_wear]}, fuel use ${this[b.fuel_use]}.`);
      if (b.measured) p.push(`Measured on ${b.measured} track${b.measured === 1 ? "" : "s"}.`);
      return p.join(" ");
    },
  },
  pt: {
    home_bop: (v, b, n, m) => (b || n ? `A BoP ${v} deixou ${[b && `${b} ${b === 1 ? "carro mais rápido" : "carros mais rápidos"}`, n && (b ? `${n} mais ${n === 1 ? "lento" : "lentos"}` : `${n} ${n === 1 ? "carro mais lento" : "carros mais lentos"}`)].filter(Boolean).join(" e ")}` : `A BoP ${v} mudou ${m} ${m === 1 ? "carro" : "carros"}`),
    map_lead: (d) => `Saiu a ${d}. Cada marca é um carro e o traço mostra de onde veio. Mais acima e à esquerda é melhor: mais potência, menos peso.`,
    map_values: (s) => `Valores para ${s.toLowerCase()}.`,
    map_alt: (g, s) => `Peso e potência de todos os carros ${g} em ${s.toLowerCase()}. Os mesmos números estão na tabela do ranking.`,
    axis_power: "Potência (PS)",
    axis_weight: "Peso (kg)",
    movers: (g) => `Maiores mudanças em ${g}`,
    movers_old: (g, now, v) => `${g} não mudou na ${now}. Últimas mudanças, na ${v}`,
    all_tracks: "Todas as pistas", see_n_changes: (n) => (n === 1 ? "Ver a alteração" : `Ver as ${n} alterações`),
    in_version: (v) => `na ${v}`,
    one_make_note: "Carro igual para todos",
    ranking_h1: (g) => `Ranking ${g}`,
    ranking_sub: (s) => `Ordem pelo ritmo real nas Daily Races em ${s.toLowerCase()}. As corridas com BoP antiga contam menos. Os carros sem corridas suficientes entram pela nossa estimativa.`,
    ranking_sub_straight: (s) => `Ordem pelo tempo nos 1000 m desde parado, com a BoP atual das ${s.toLowerCase()}.`,
    col_pos: "Pos.",
    col_car: "Carro",
    col_level: "Nível",
    col_source: "Origem",
    col_last: "Última BoP",
    never_changed: "Nunca mudou",
    level_x: (l) => `Nível ${l}`,
    position: "Posição",
    of_n: (n) => `de ${n}`,
    pp_nth: (n) => `${n}.º em PP`, straight_nth: (n) => `${n}.º em reta`,
    same: "Igual",
    ctx_now: "Ver a BoP atual",
    best_where: "Onde rende mais",
    tyres_fuel: "Pneus e combustível (estimativa)",
    wear_is: (l) => `Desgaste ${l}`,
    fuel_is: (l) => `Consumo ${l}`,
    upd_h1: (v) => `BoP ${v}`,
    released: (d) => `Saiu a ${d}.`,
    src_live: (p) => `${p}% do top 100`,
    updates_title: "Todas as atualizações de BoP",
    updates_sub: "Quantos carros ficaram mais lentos ou mais rápidos em cada versão do jogo.",
    nav_drag: "Arranque", drag_title: "Corrida de arranque", drag_lead: "1000 m desde parado, em tempo real. Põe carros diferentes a correr, ou um carro contra a sua BoP antiga.", drag_class: "Classe", drag_version: (n) => `Versão de BoP do ${n}`, drag_now: "atual", drag_remove: (n) => `Retirar ${n}`, drag_add: "Juntar um carro…", drag_no_more: (n) => `Não há outra versão de BoP do ${n} para correr.`, drag_go: "Partida", drag_skip: "Saltar para o resultado", drag_again: "Repetir", drag_copy: "Copiar link", drag_copied: "Link copiado.", drag_win: (a, s, m, b) => `${a} ganha por ${s} s, ${m} m à frente do ${b}.`, drag_tie: (a, b) => `Empate: ${a} e ${b}.`, drag_car: "Corrida de arranque", drag_note: "Os tempos de 0–400 m e 0–1000 m vêm das fichas do GT ENG!NE, com a BoP das pistas médias. As posições entre esses pontos são calculadas. Ganhar aqui não é ganhar uma corrida: faltam as curvas, os pneus e o cone de ar.",
    // mais páginas
    more_title: "Mais para explorar", nav_meta: "Meta", meta_title: "História do meta", meta_card: "Que carros fazem os melhores tempos, mês a mês.", series_title: "World Series por marca", series_card: "Como o melhor carro de cada marca se dá em cada pista da Manufacturers Cup.", compare_title: "Comparar carros", compare_card: "Dois a quatro carros lado a lado, em qualquer versão da BoP.", drag_card: "1000 m desde parado, em tempo real.",
    // guia semanal
    // página BoP
    // página do meta
    // world series
    nav_rankings: "Rankings", nav_tracks: "Pistas", nav_about: "Sobre", nav_help: "Ajuda", nav_bop: "BoP", nav_search: "Pesquisa", settings: "Definições", close: "Fechar", skip: "Saltar para o conteúdo", theme_toggle: "Mudar tema claro/escuro",
    loading: "A carregar…", load_error: "Não foi possível carregar os dados. Verifica a ligação e tenta outra vez.", retry: "Tentar outra vez", bop_explain: "O BoP (Balance of Performance) é o ajuste de potência e peso que a Polyphony faz para equilibrar os carros de corrida.",
    no_change: "sem alterações", search_car: "Procurar carro ou marca…", search_track: "Procurar pista…",
    track_type: "Tipo de pista", set_h: "Pistas rápidas", set_m: "Pistas médias", set_l: "Pistas lentas",
    set_h_long: "Pistas rápidas", set_m_long: "Pistas médias", set_l_long: "Pistas lentas",
    col_pp: "Nível de performance (PP)", col_traits: "Pontos fortes",
    level_S: "S: dos melhores", level_A: "A: forte", level_B: "B: médio", level_C: "C: mais fraco",
    rank_note: "Posição = ritmo real nas Daily Races em pistas deste tipo, quando o carro aparece nas leaderboards (top 1000 voltas) de pelo menos 2 delas. As pistas onde só correu com uma BoP antiga contam menos, por isso são precisas mais. Caso contrário, é a nossa estimativa a partir do BoP (marcada \"Estimativa\"). Níveis: S = 10 % melhores, A = 35 % melhores, B = 70 % melhores, C = restantes.", src_pace: (n, old) => `Ritmo real, ${n} ${n === 1 ? "pista" : "pistas"}${old ? ` (${old === n ? "todas" : old} com BoP antiga)` : ""}`,
    no_match: "Nenhum carro encontrado.", find_car: "Que carro para que pista?", find_car_sub: "Escolhe a pista e a classe para ver os melhores carros, com base em tempos reais das leaderboards.",
    pick_track: "Escolhe uma pista", go: "Ver carros", tyres: "Pneus", fuel: "Combustível", tyre_wear: "Desgaste de pneus",
    buff: "Mais rápido", nerf: "Mais lento", mixed: "Misto", unchanged: "Sem alteração", first_seen: "Primeira aparição",
    pp_only: "só PP", bop_of: (s) => `BoP ${s.toLowerCase()}`,
    rss: "Subscrever (RSS)",
    update_note: "Efeito = variação média da relação potência/peso nos conjuntos de BoP alterados: mais rápido acima de +0,25 %, mais lento abaixo de −0,25 %, senão misto.",
    col_verdict: "Efeito",
    ctx_title: (v, d) => `Performance na ${v} (${d})`, ctx_hint: "Escolhe uma versão para ver como o carro estava nessa altura.",
    track_fit: "Pistas a seu favor", strengths: "Pontos fortes", weaknesses: "Pontos fracos", none: "nada se destaca", estimates: "Estimativas relativas à classe (peso, binário, tração, potência).",
    specs: "Especificações (BoP de pista média)", power: "Potência", weight: "Peso", balance: "Distribuição F:T", handling: "Comportamento a baixa / alta velocidade", notes: "Notas",
    sec_tech: "Detalhes técnicos", sec_straight: "Em reta", map_title: "Mapa da pista", gte_map: "Mapa da pista (GT ENG!NE)", map_caption: (lap, car) => `Trajetória da nossa volta mais rápida gravada aqui: ${lap} com o ${car}, medida com o gt7-telemetry. Cor = velocidade, de amarelo (lento) a verde (rápido); o ponto marca a linha de partida.`, order: "Ordem", order_pace: "Ritmo de corrida", order_straight: "Em reta", straight_note: "Tempos de aceleração desde parado com a BoP atual desse tipo de pista, das fichas do GT ENG!NE. Menor é mais rápido. Posição = tempo de 0–1000 m dentro da classe.",
    history: "Histórico", bop_changes: "Alterações de BoP", col_version: "Versão", col_date: "Data",
    track_record: "Registo nas leaderboards", track_record_sub: "Resultados das Daily Races com este carro (top 1000 voltas por evento).", gap: "Diferença", events: "Eventos",
    tracks_title: "Pistas", tracks_sub: "Escolhe um traçado para ver que carros são mais rápidos lá.", with_data: (n) => `${n} evento${n === 1 ? "" : "s"} com leaderboard`, no_data: "só estimativa do modelo",
    track_cars: "Melhores carros", ev_model: "Estimativa",
    gap_note: "Diferença = mediana das 20 melhores voltas do carro vs. as 20 voltas mais rápidas do evento (top 500). Eventos antigos ou anteriores à última alteração de BoP do carro contam menos.",
    top100: "no top 100", race_events: "Eventos Daily Race", no_events: "Ainda não houve Daily Race desta classe aqui — o ranking é a estimativa do modelo para este tipo de pista.",
    low: "baixo", medium: "médio", high: "alto", neutral: "neutro", understeer: "subviragem", oversteer: "sobreviragem",
    more_about: (x) => `Mais informação sobre ${x}`,
    term_bop: "BoP", term_pp: "PP", term_ps_t: "PS/t", term_balance: "distribuição de peso", term_track_types: "tipos de pista", term_level: "nível", term_estimates: "estimativas de pneus e combustível",
    help_bop: "O BoP (Balance of Performance) é o ajuste de potência e peso que a Polyphony faz para equilibrar os carros de corrida.",
    help_pp: "Pontos de Performance: o número do Gran Turismo que diz quão rápido é um carro. Mais alto significa mais rápido. Dentro de uma classe, o BoP tenta aproximar todos os carros.",
    help_ps_t: "Cavalos por tonelada de peso. Mais alto significa melhor aceleração.",
    help_balance: "Como o peso do carro se divide entre a frente e a traseira, por exemplo 47:53.",
    term_balance_idx: "índice de equilíbrio", help_balance_idx: "Quantos carros disputam mesmo o topo das Daily Races (top 100 voltas). 1.0 quer dizer que um carro faz quase todas as voltas; 5 quer dizer que as voltas se repartem como se cinco carros fossem igualmente populares. Quanto mais alto, mais equilibrado está o BoP.",
    bal_update: (n, e) => `Equilíbrio nas Daily Races: ${n} carros efetivos (${e} ${e === 1 ? "corrida" : "corridas"})`, bal_prev: (n) => `antes: ${n}`, bal_race: (n) => `Equilíbrio esta semana: ${n} carros efetivos`,
    help_track_types: "Desde a atualização 1.19, cada carro tem três afinações de BoP: uma para pistas rápidas (retas longas, por ex. Monza), uma para pistas médias e uma para pistas lentas e sinuosas (por ex. Tsukuba).",
    help_level: "Onde o carro fica na sua classe, com base em tempos reais das Daily Races neste tipo de pista (ou na nossa estimativa quando não há corridas suficientes): S = 10 % melhores, A = 35 % melhores, B = 70 % melhores, C = restantes.",
    help_estimates: "O desgaste de pneus e o consumo são estimados a partir do peso, binário, tração e potência.",
    measured: "Medido", m_fuel: "consumo", m_grip: "aderência", per_lap: "%/volta", laps_n: (n) => `${n} volta${n === 1 ? "" : "s"}`, term_measured: "valores medidos",
    help_measured: "O consumo é medido nas voltas do autor (combustível e desgaste x1). A aderência é um indicador: quanto caiu a aderência em curva por volta. O GT7 não indica o desgaste dos pneus.",


    home_title: "Como é que o BoP mudou o teu carro?", find_label: "Procura o teu carro", find_ph: "por ex. Ferrari 296", find_empty: "Nenhum carro encontrado para «{q}». Experimenta só a marca, por ex. «Ferrari».",
    leader: (g) => `N.º 1 em ${g} agora`, see_ranking: "Ver o ranking completo", leaders_title: "Os mais rápidos de cada classe",
    date_fmt: "Publicada",
    est_mark: "Estimativa: poucos dados de corrida",
    show_all: (n) => `Ver os ${n} carros`,
    bop_line: (v, d, up, down) => `${v} · ${d} · ▲ ${up} mais rápidos · ▼ ${down} mais lentos`, why_rules: "Porquê estes carros",
    chart_alt: (m, a, b, n) => `${m} em pistas médias: passou de ${a} para ${b} ao longo de ${n} versões do jogo.`, no_changes: (v) => `Ainda sem alterações de BoP desde a versão ${v}.`,
    help_title: "Ajuda", how_title: "Como usar o site",
    step1: "Procura o teu carro: escreve o nome ou a marca na pesquisa, no topo de todas as páginas.",
    step2: "Lê o que mudou: a página do carro começa com um resumo simples e os números atuais, e depois o histórico de BoP.",
    step3: "Compara com a classe: o ranking mostra onde fica cada carro.",
    glossary_title: "Palavras usadas neste site", data_title: "De onde vêm os dados",
    data_text: 'Os valores de BoP vêm do <a href="https://gt-engine.com/gt7/">GT ENG!NE</a>, que regista todas as atualizações do Gran Turismo 7 desde a 1.15. Este site procura novas atualizações todas as segundas-feiras.',
    privacy_text: "As visitas são contadas de forma anónima com o GoatCounter: sem cookies e sem dados pessoais.",
    generated: "Última atualização", not_official: "Este é um site feito por fãs, sem ligação à Polyphony Digital ou à Sony.",
    nav_week: "Esta semana", week_title: "Daily Races desta semana", this_week: "Esta semana", next_week: "Próxima semana",
    week_strip: "Daily Races desta semana", one_make_label: "Marca única", stale_note: (d) => `Este guia pode estar desatualizado: foi atualizado pela última vez a ${d}.`, see_guide: "Ver o guia completo", best_bet: "Melhor aposta", top5: (n) => (n === 1 ? "O melhor carro" : `Os ${n} melhores carros`), other_class: (c) => `Esta corrida usa carros ${c}. O radar só cobre Gr.1–4.`,
    src_real: (n) => `Corridas anteriores (${n} voltas)`, src_est: "Estimativa", one_make: (c) => `Todos usam o mesmo carro: ${c}`,
    other_race: "O BoP não se aplica a esta corrida. Escolhe um carro dentro do limite de PP.",
    tbd_race: (d) => `A classe é anunciada quando a corrida começar${d ? ` (${d})` : ""}.`,
    next_empty: "As corridas da próxima semana ainda não saíram. Normalmente aparecem a meio da semana.", no_track_data: "Ainda não há dados para esta pista.",
    copy: "Copiar resumo", copied: "Copiado!", copy_manual: "Copia este texto:", summary_best: "melhores", and: "e", saves_tyres: "poupa pneus",
    rules_tyres: (x) => `Pneus: ${x}`, rules_fuel: (n) => `Combustível ×${n}`, rules_wear: (n) => `Desgaste ×${n}`, race_letter: (l) => `Corrida ${l}`,
    term_fuel_x: "multiplicador de combustível", term_wear_x: "multiplicador de desgaste",
    help_fuel_x: "Quanto mais depressa que o normal o carro gasta combustível nesta corrida. ×2 significa o dobro, por isso podes ter de poupar ou ir às boxes.",
    help_wear_x: "Quanto mais depressa que o normal os pneus se gastam nesta corrida. ×5 significa cinco vezes mais, por isso os carros que poupam pneus ganham vantagem.",
    tyre_RH: "Corrida Duros", tyre_RM: "Corrida Médios", tyre_RS: "Corrida Macios", tyre_IM: "Intermédios", tyre_W: "Chuva",
    tyre_CH: "Conforto Duros", tyre_CM: "Conforto Médios", tyre_CS: "Conforto Macios", tyre_SH: "Desportivos Duros", tyre_SM: "Desportivos Médios", tyre_SS: "Desportivos Macios",
    img_credit: "Imagens dos carros © Polyphony Digital Inc. / Sony Interactive Entertainment",
    footer_est: "Desgaste de pneus e consumo são estimativas", unofficial: "Sem ligação à Polyphony Digital",
    tr: { "straight-line speed": "velocidade em reta", acceleration: "aceleração", "low-speed cornering": "curvas lentas", "high-speed cornering": "curvas rápidas" },
    summary(b) {
      const p = [];
      const d = b.delta || {};
      if (b.changed && (d.power_ps || d.weight_kg)) {
        const bits = [d.power_ps && `${d.power_ps > 0 ? "+" : "−"}${Math.abs(d.power_ps)} PS`, d.weight_kg && `${d.weight_kg > 0 ? "+" : "−"}${Math.abs(d.weight_kg)} kg`].filter(Boolean);
        p.push(`${cap(this[b.verdict] || b.verdict)} (${bits.join(", ")}).`);
      }
      const set = this["set_" + b.best_set + "_long"].toLowerCase();
      p.push(`${b.rank}.º de ${b.of} (nível ${b.tier}), ${b.all_rounder ? `polivalente, com ligeira vantagem em ${set}` : `mais forte em ${set}`}.`);
      if (b.strengths.length) p.push(`Bom em ${b.strengths.map((s) => this.tr[s]).join(", ")}.`);
      p.push(`Desgaste de pneus estimado ${this[b.tyre_wear]}, consumo ${this[b.fuel_use]}.`);
      if (b.measured) p.push(`Medido em ${b.measured} pista${b.measured === 1 ? "" : "s"}.`);
      return p.join(" ");
    },
  },
};
export let lang = "en";
try { lang = localStorage.getItem("lang") || (navigator.language.startsWith("pt") ? "pt" : "en"); } catch { /* storage blocked */ }
// save: only when the visitor chose it; opening a shared /pt/ link must not change their preference
export function setLang(l, save = true) {
  lang = l;
  if (!save) return;
  try { localStorage.setItem("lang", l); } catch { /* ignore */ }
}
export const t = (k, ...a) => { const v = I18N[lang][k] ?? I18N.en[k] ?? k; return typeof v === "function" ? v(...a) : v; };
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const summary = (b) => (b ? I18N[lang].summary(b) : "");
