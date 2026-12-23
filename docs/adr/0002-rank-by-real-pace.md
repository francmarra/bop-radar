# 2. Rank cars by real Daily Race pace, validated by a backtest

Date: 2026-10-16 · Status: accepted, evidence rule amended 2026-12-23

## Context
The usual proxy for "best car under this BoP" is the PP number. Players care about lap times in real races.

## Decision
Rank cars per class and BoP track type by real pace from Daily Race leaderboards (≥ 2 layouts with ≥ 10 laps under
the current BoP), falling back to the model estimate. The rules were fixed up front and then checked with
`gt7bop evaluate`, which predicts each past race using only earlier data.

## Consequences
- Backtest over 40 events: mean Spearman ρ **+0.25** for real pace vs **+0.14** for PP; better in 65 % of events.
- 17 alternative rule sets were tried afterwards; none scored higher, so the original rules stayed (no tuning to
  the test set).
- 40 events is a small, noisy sample — the README states it next to the result.

## Amendment, 2026-12-23: races on an older BoP
**Problem.** Only 16 of 372 positions (car × track type) had real pace. Two causes: a BoP change on one track type threw
away the car's races on all three, and any race before the change counted for nothing.

**Decision.** A change only ages races on the track type it changed. A layout the car raced only before that change counts
as 0.4 of a layout, the weight its laps already had, and real pace still needs the equivalent of 2 layouts. The site says how
many layouts are on an older BoP.

**Backtest** (data of 2026-12-23, BoP 1.73; difference to the old rule with its 90 % interval):

| Rule | Real pace | mean ρ, ≥ 8 cars (44 events) | top-100 laps by the 5 best (107 events) |
|---|---|---|---|
| Before | 16 | 0.217 | 43.8 % |
| Change counted per track type | 28 | 0.199 (−0.018 [−0.034, −0.004]) | 45.6 % (+1.8 [+0.2, +4.1]) |
| **Plus older BoP at 0.4 of a layout** | **41** | 0.182 (−0.035 [−0.080, +0.011]) | 47.8 % (+4.1 [+0.9, +7.5]) |
| Plus older BoP as a full layout | 68 | 0.162 (−0.055 [−0.093, −0.018]) | 48.0 % (+4.2 [+0.9, +7.6]) |

- Accepted trade-off: the ranking names the cars that fill the top 100 more often, and orders the whole field slightly worse.
- Full weight was rejected: the drop in ρ is clear of noise there, for no more top-100 laps.
- The rule was picked after seeing these numbers, so they are not an independent test. The top-5 measure was added in the same change.
- Not adopted, no proven gain: correcting old gaps by the car's power-to-weight change, and a single shrinkage model.
- Older races cannot be backfilled for now: the gtsh-rank.com archive refuses automated access, and that is respected.
