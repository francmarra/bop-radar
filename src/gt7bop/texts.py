"""What the pre-rendered pages say, in English and Portuguese, plus the header and footer strings the app already has.

Same idea as `I18N` in site/js/i18n.js: both languages have the same names (tests/test_render.py checks it), and a text
that depends on data is a function. Body texts go into the page as they are, so the caller escapes what it passes in;
titles, descriptions and `series_lead` are plain text and are escaped where they are used."""

import json
import re
from calendar import month_name
from html import escape
from types import SimpleNamespace

NAME = "GT7 BoP Radar"
MONTHS_PT = ("janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro")


def _s(n: int) -> str:
    return "" if n == 1 else "s"


EN = SimpleNamespace(
    og_locale="en_GB",
    date=lambda day: day,
    month=lambda day: f"{month_name[int(day[5:7])]} {day[:4]}",
    dec=lambda number: number,  # a formatted number, with the decimal mark of the language
    verdict={"buff": "Faster", "nerf": "Slower", "mixed": "Mixed"},
    count=lambda verdict, n: f"{n} {({'buff': 'faster', 'nerf': 'slower', 'mixed': 'mixed'})[verdict]}",
    no_changes="no changes",
    set_heading={"h": "Fast-speed tracks", "m": "Medium-speed tracks", "l": "Slow-speed tracks"},
    set_track={"h": "Fast-speed track", "m": "Medium-speed track", "l": "Slow-speed track"},
    set_tracks={"h": "fast tracks", "m": "medium tracks", "l": "slow tracks"},
    version=lambda v: f"Version {v}",
    new_cars="New cars",
    new_in=lambda group, n: f"new in {group}",

    home_title=f"{NAME} — best Gr.1–4 cars and every BoP change",
    home_desc=("Gran Turismo 7 Balance of Performance history, per-car context and the best Gr.1–Gr.4 cars, "
               "ranked by real Daily Race pace."),
    home_h1="How did BoP change your car?",
    home_lead="BoP (Balance of Performance) is the power and weight adjustment Polyphony makes to keep race cars even.",
    home_leaders="No. 1 in each class",
    home_links={"ranking/": "Cars by class", "week/": "Daily Races this week", "tracks/": "Tracks", "updates/": "BoP updates",
                "meta/": "Meta history", "series/": "World Series by brand", "compare/": "Compare cars", "drag/": "Drag race", "help/": "Help"},
    home_latest=lambda v, date: f"Latest BoP: version {v} ({date})",
    home_all="See all changes",

    ranking_title="Best GT7 Gr.1–4 cars by class",
    ranking_desc="The best Gran Turismo 7 Gr.1–Gr.4 cars under the current BoP, ranked by real Daily Race pace on fast, medium and slow tracks.",
    ranking_h1="Cars by class",

    updates_title="Every GT7 BoP update",
    updates_desc="Every Gran Turismo 7 Balance of Performance update since 1.15 for Gr.1–Gr.4 cars, explained.",
    updates_h1="BoP updates",
    updates_rss="Subscribe (RSS)",
    updates_nerf="Nerf risk now",

    update_title=lambda v: f"GT7 BoP update {v} — what changed",
    update_desc=lambda v, date, summary: f"Gran Turismo 7 BoP update {v} ({date}): {summary}.",
    update_h1=lambda v: f"BoP update {v}",
    update_released=lambda date: f"Released {date}.",

    car_title=lambda car: f"{car} BoP history",
    car_desc=lambda car, group, maker, since, level, tracks:
        f"{car} ({group}, {maker}) in Gran Turismo 7: every BoP change since {since}{level}, best on {tracks}.",
    car_level=lambda tier, rank, n: f", level {tier} (#{rank}/{n})",
    car_standing=lambda tier, rank, n, group, tracks, source: f"Level {tier}: #{rank} of {n} in {group} on {tracks} ({source}).",
    car_pace=lambda n, old: f"real Daily Race pace on {n} tracks" + (f", {old} with an older BoP" if old else ""),
    car_estimate="estimate",
    car_history="BoP history",
    car_no_changes=lambda v: f"No BoP changes since version {v}.",

    tracks_title="Best GT7 cars for every track",
    tracks_desc="The best Gran Turismo 7 Gr.1–Gr.4 cars for each track, from real Daily Race leaderboards.",
    tracks_h1="Tracks",
    tracks_lead="Pick a track and class to see which cars are fastest there.",
    track_title=lambda group, track: f"Best GT7 {group} cars at {track}",
    track_desc=lambda group, track, n, top:
        f"The best Gran Turismo 7 {group} cars at {track} under the current BoP, from {n} Daily Race leaderboard{_s(n)}: {top}.",
    track_h1=lambda group, track: f"Best {group} cars at {track}",
    track_races=lambda n: f"{n} Daily Race{_s(n)} with leaderboards.",
    track_level=lambda tier: f"level {tier}",
    track_events="Daily Races here",
    track_event=lambda date, race, tyres, fuel, wear, bop: f"{date}: Race {race}, tyres {tyres}, fuel {fuel}, tyre wear {wear}, BoP {bop}",

    week_title="This week's GT7 Daily Races — best cars",
    week_desc="This week's Gran Turismo 7 Daily Races: tracks, rules and the best cars for each race under the current BoP.",
    week_h1="This week's Daily Races",
    week_race=lambda letter, track: f"Race {letter} · {track}",
    week_class=lambda race: race.get("category") or "",  # races outside Gr.1–4, as GT ENG!NE names them
    week_of=lambda date: f"Week of {date}",
    week_next="Next week",
    week_tbd="The class of each race is only announced when it starts.",
    week_if=lambda group: f"If it is {group}",

    drag_title="GT7 drag race: compare cars and BoP versions",
    drag_desc="Race Gran Turismo 7 Gr.1–Gr.4 cars over 1000 m with their real acceleration times, or one car against its own older BoP.",
    drag_h1="Drag race",
    drag_lead=("1000 m from a standing start, in real time. Race different cars, or one car against its own older BoP. 0–400 m and "
               "0–1000 m times come from GT ENG!NE car specs; the positions in between are calculated."),

    meta_title=lambda groups: f"GT7 meta history: the top {' and '.join(groups)} cars month by month",
    meta_desc=lambda led, since:
        f"{led[0].upper()}{led[1:]} in the Gran Turismo 7 Daily Races since {since}. See who set the fastest laps each month and which cars risk a nerf.",
    meta_led=lambda n, group: f"{n} different cars have led {group}" if n != 1 else f"one car has led {group}",
    meta_and=" and ",
    meta_h1="Meta history",
    meta_lead=lambda since, led: f"Since {since}, {led}. The leader of a month is the car with the most laps in the top 100 of its Daily Races.",
    meta_months=lambda group: f"{group} month by month",
    meta_cols=("Month", "Races", "Share of the laps in the top 100", "BoP updates"),
    meta_so_far="so far",
    nerf_h2="Nerf risk",
    nerf_found=lambda threshold, slower, cases, pct, pct_all:
        f"A nerf is a BoP update that makes a car slower. Cars that set {threshold}% or more of the laps in the top 100 were made slower by "
        f"the next BoP in {slower} of {cases} cases ({pct}%). For all cars it was {pct_all}%.",
    nerf_sample=lambda n: f"Only {n} update{_s(n)} so far, so read it as a risk, not a forecast.",
    nerf_now=lambda threshold, since: f"Cars at {threshold}% or more since BoP {since}",

    series_title="GT7 Manufacturers Cup: which brand to sign with",
    series_desc=lambda n, season, top:
        f"Which brand is strong on which track? All {n} brands on the {season} Gran Turismo 7 Manufacturers Cup tracks, under the current BoP. "
        f"Best on average, by our ratings: {top}.",
    series_h1="World Series by brand",
    series_lead=lambda n, season:
        f"Every brand's best Gr.3 car on the {n} tracks of the {season} Manufacturers Cup, with today's BoP. "
        "The positions are our ratings, not that season's results.",
    series_checked=lambda season, date: f"The {season} calendar was not out on {date}, so its tracks may be different.",
    series_all="All brands",
    series_cols=lambda best_of: ("Position", "Brand", f"Average of the best {best_of}"),
    series_note=("Each number is the brand's place on that track. * = estimate: its car has no Daily Race laps there. "
                 "Some of the other laps are from an older BoP."),
    series_left_out=lambda maker, cars, season: f"{maker} ({cars}) is not on the {season} brand list, so it is not in the table.",
    series_calendar=lambda season: f"{season} calendar",
    series_best=lambda maker, car: f"Best rated there today: {maker}, with the {car}",
    series_estimate="estimate",

    help_title="Help and glossary",
    help_desc="How to use GT7 BoP Radar, what BoP, PP, PS/t and levels mean, and where the data comes from.",
    help_h1="Help",
    help_lead=("Find your car with the search box, read what changed in its BoP history and compare it with its class. Levels: S = top 10 %, "
               "A = top 35 %, B = top 70 %, C = the rest, based on real Daily Race pace when available."),
)

PT = SimpleNamespace(
    og_locale="pt_PT",
    date=lambda day: "/".join(reversed(day.split("-"))),  # as fmtDate in the app
    month=lambda day: f"{MONTHS_PT[int(day[5:7]) - 1]} de {day[:4]}",
    dec=lambda number: number.replace(".", ","),
    verdict={"buff": "Mais rápido", "nerf": "Mais lento", "mixed": "Misto"},
    count=lambda verdict, n: f"{n} {({'buff': 'mais rápido', 'nerf': 'mais lento', 'mixed': 'misto'})[verdict]}{_s(n)}",
    no_changes="sem alterações",
    set_heading={"h": "Pistas rápidas", "m": "Pistas médias", "l": "Pistas lentas"},
    set_track={"h": "Pista rápida", "m": "Pista média", "l": "Pista lenta"},
    set_tracks={"h": "pistas rápidas", "m": "pistas médias", "l": "pistas lentas"},
    version=lambda v: f"Versão {v}",
    new_cars="Carros novos",
    new_in=lambda group, n: f"novo{_s(n)} em {group}",

    home_title=f"{NAME} — melhores carros Gr.1–4 e todas as alterações de BoP",
    home_desc=("Histórico da Balance of Performance (BoP) do Gran Turismo 7, o contexto de cada carro e os melhores carros Gr.1–Gr.4, "
               "ordenados pelo ritmo real nas Daily Races."),
    home_h1="Como é que a BoP mudou o teu carro?",
    home_lead="A BoP (Balance of Performance) é o ajuste de potência e peso que a Polyphony faz para equilibrar os carros de corrida.",
    home_leaders="N.º 1 de cada classe",
    home_links={"ranking/": "Carros por classe", "week/": "Daily Races desta semana", "tracks/": "Pistas", "updates/": "Atualizações de BoP",
                "meta/": "História do meta", "series/": "World Series por marca", "compare/": "Comparar carros", "drag/": "Corrida de arranque",
                "help/": "Ajuda"},
    home_latest=lambda v, date: f"Última BoP: versão {v} ({date})",
    home_all="Ver todas as alterações",

    ranking_title="Melhores carros Gr.1–4 do GT7 por classe",
    ranking_desc=("Os melhores carros Gr.1–Gr.4 do Gran Turismo 7 com a BoP atual, ordenados pelo ritmo real nas Daily Races em pistas "
                  "rápidas, médias e lentas."),
    ranking_h1="Carros por classe",

    updates_title="Todas as atualizações de BoP do GT7",
    updates_desc="Todas as atualizações da Balance of Performance do Gran Turismo 7 desde a 1.15 para carros Gr.1–Gr.4, explicadas.",
    updates_h1="Atualizações de BoP",
    updates_rss="Subscrever (RSS, em inglês)",
    updates_nerf="Risco de nerf agora",

    update_title=lambda v: f"Atualização de BoP {v} do GT7: o que mudou",
    update_desc=lambda v, date, summary: f"Atualização de BoP {v} do Gran Turismo 7 ({date}): {summary}.",
    update_h1=lambda v: f"Atualização de BoP {v}",
    update_released=lambda date: f"Saiu a {date}.",

    car_title=lambda car: f"Histórico de BoP do {car}",
    car_desc=lambda car, group, maker, since, level, tracks:
        f"{car} ({group}, {maker}) no Gran Turismo 7: todas as alterações de BoP desde a {since}{level}, melhor em {tracks}.",
    car_level=lambda tier, rank, n: f", nível {tier} ({rank}.º de {n})",
    car_standing=lambda tier, rank, n, group, tracks, source: f"Nível {tier}: {rank}.º de {n} carros {group} em {tracks} ({source}).",
    car_pace=lambda n, old: f"ritmo real nas Daily Races em {n} pista{_s(n)}" + (f", {old} com BoP antiga" if old else ""),
    car_estimate="estimativa",
    car_history="Histórico de BoP",
    car_no_changes=lambda v: f"Sem alterações de BoP desde a versão {v}.",

    tracks_title="Melhores carros do GT7 para cada pista",
    tracks_desc="Os melhores carros Gr.1–Gr.4 do Gran Turismo 7 em cada pista, a partir das leaderboards reais das Daily Races.",
    tracks_h1="Pistas",
    tracks_lead="Escolhe uma pista e uma classe para veres que carros são mais rápidos lá.",
    track_title=lambda group, track: f"Melhores carros {group} em {track}",
    track_desc=lambda group, track, n, top:
        f"Os melhores carros {group} do Gran Turismo 7 em {track} com a BoP atual, a partir de {n} leaderboard{_s(n)} de Daily Races: {top}.",
    track_h1=lambda group, track: f"Melhores carros {group} em {track}",
    track_races=lambda n: f"{n} Daily Race{_s(n)} com leaderboard.",
    track_level=lambda tier: f"nível {tier}",
    track_events="Daily Races nesta pista",
    track_event=lambda date, race, tyres, fuel, wear, bop:
        f"{date}: Corrida {race}, pneus {tyres}, combustível {fuel}, desgaste de pneus {wear}, BoP {bop}",

    week_title="Daily Races desta semana no GT7: melhores carros",
    week_desc="Daily Races desta semana no Gran Turismo 7: as pistas, as regras e os melhores carros para cada corrida com a BoP atual.",
    week_h1="Daily Races desta semana",
    week_race=lambda letter, track: f"Corrida {letter} · {track}",
    week_class=lambda race: "Marca única" if race.get("kind") == "one-make" else race.get("category") or "",
    week_of=lambda date: f"Semana de {date}",
    week_next="Próxima semana",
    week_tbd="A classe de cada corrida só é anunciada quando ela começa.",
    week_if=lambda group: f"Se for {group}",

    drag_title="Corrida de arranque no GT7: compara carros e versões da BoP",
    drag_desc=("Corrida de arranque (drag race) de 1000 m com carros Gr.1–Gr.4 do Gran Turismo 7 e os seus tempos de aceleração reais, "
               "ou um carro contra a sua BoP antiga."),
    drag_h1="Corrida de arranque",
    drag_lead=("1000 m desde parado, em tempo real. Põe carros diferentes a correr, ou um carro contra a sua BoP antiga. Os tempos de 0–400 m e "
               "0–1000 m vêm das fichas do GT ENG!NE; as posições entre esses pontos são calculadas."),

    meta_title=lambda groups: f"Meta do GT7: os melhores carros {' e '.join(groups)} mês a mês",
    meta_desc=lambda led, since:
        f"{led[0].upper()}{led[1:]} nas Daily Races do Gran Turismo 7 desde {since}. Vê quem fez as voltas mais rápidas em cada mês e que carros "
        "estão em risco de nerf.",
    meta_led=lambda n, group: f"{n} carros diferentes lideraram a classe {group}" if n != 1 else f"um só carro liderou a classe {group}",
    meta_and=" e ",
    meta_h1="História do meta",
    meta_lead=lambda since, led: f"Desde {since}, {led}. Lidera o mês o carro com mais voltas no top 100 das Daily Races.",
    meta_months=lambda group: f"{group} mês a mês",
    meta_cols=("Mês", "Corridas", "Percentagem das voltas no top 100", "Atualizações de BoP"),
    meta_so_far="até agora",
    nerf_h2="Risco de nerf",
    nerf_found=lambda threshold, slower, cases, pct, pct_all:
        f"Um nerf é uma atualização da BoP que deixa um carro mais lento. Os carros que fizeram {threshold}% ou mais das voltas do top 100 "
        f"ficaram mais lentos na BoP seguinte em {slower} de {cases} casos ({pct}%). Entre todos os carros foram {pct_all}%.",
    nerf_sample=lambda n: (f"Foram só {n} atualizações" if n != 1 else "Foi só 1 atualização")
        + " até agora, por isso lê isto como um risco, não como uma previsão.",
    nerf_now=lambda threshold, since: f"Carros com {threshold}% ou mais desde a BoP {since}",

    series_title="Manufacturers Cup do GT7: que marca escolher",
    series_desc=lambda n, season, top:
        f"Que marca é forte em que pista? As {n} marcas nas pistas da Manufacturers Cup de {season} do Gran Turismo 7, com a BoP atual. "
        f"Melhores em média, segundo a nossa avaliação: {top}.",
    series_h1="World Series por marca",
    series_lead=lambda n, season:
        f"O melhor carro Gr.3 de cada marca nas {n} pistas da Manufacturers Cup de {season}, com a BoP de hoje. "
        "As posições são a nossa avaliação, não os resultados dessa época.",
    series_checked=lambda season, date: f"O calendário de {season} ainda não tinha saído a {date}, por isso as pistas podem ser outras.",
    series_all="Todas as marcas",
    series_cols=lambda best_of: ("Posição", "Marca", f"Média das {best_of} melhores"),
    series_note=("Cada número é o lugar da marca nessa pista. * = estimativa: o carro da marca não tem lá voltas em Daily Races. "
                 "Algumas das outras voltas são com BoP antiga."),
    series_left_out=lambda maker, cars, season: f"A {maker} ({cars}) não está na lista de marcas de {season}, por isso não entra na tabela.",
    series_calendar=lambda season: f"Calendário de {season}",
    series_best=lambda maker, car: f"Melhor avaliação lá hoje: {maker}, com o {car}",
    series_estimate="estimativa",

    help_title="Ajuda e glossário",
    help_desc="Como usar o GT7 BoP Radar, o que querem dizer BoP, PP, PS/t e os níveis, e de onde vêm os dados.",
    help_h1="Ajuda",
    help_lead=("Procura o teu carro na pesquisa, lê o que mudou no histórico de BoP e compara-o com a classe. Níveis: S = 10 % melhores, "
               "A = 35 % melhores, B = 70 % melhores, C = restantes, com base no ritmo real nas Daily Races quando existe."),
)

TEXTS = {"en": EN, "pt": PT}

DATA_T = re.compile(r'(<(\w+)\b[^>]*\bdata-t="([^"]*)"[^>]*>)[^<]*(?=</\2>)')


def ui_strings(js: str, lang: str, keys: set[str]) -> dict[str, str]:
    """The strings called `keys` in one language of site/js/i18n.js. Only plain "..." values, each found exactly once:
    anything else stops the build, because a page that is half in English is easy to miss."""
    block = re.search(rf"^  {lang}: \{{\n(.*?)^  \}},$", js, re.DOTALL | re.MULTILINE)
    if not block:
        raise ValueError(f"i18n.js: no {lang!r} block")
    out = {}
    for key in sorted(keys):
        found = re.findall(rf'(?:^|[{{,])\s*{re.escape(key)}: ("(?:[^"\\\n]|\\.)*")(?=\s*(?:,|$))', block[1], re.MULTILINE)
        if len(found) != 1:
            raise ValueError(f'i18n.js: {key!r} needs exactly one plain "..." string in the {lang!r} block, found {len(found)}')
        out[key] = json.loads(found[0])
    return out


def localize_shell(shell: str, js: str, lang: str) -> str:
    """The shell with its data-t elements already in `lang`, as main.js would fill them on boot."""
    keys = set(re.findall(r'\bdata-t="([^"]*)"', shell))
    strings = ui_strings(js, lang, keys)
    html, n = DATA_T.subn(lambda m: m[1] + escape(strings[m[3]]), shell)
    if (left := shell.count('data-t="') - n):
        raise ValueError(f"index.html: {left} data-t elements hold more than text")
    html, n = re.subn(r'<html lang="\w+">', f'<html lang="{lang}">', html)
    if n != 1:
        raise ValueError('index.html: no <html lang="..">')
    return html
