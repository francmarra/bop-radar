import type { CarSummaryDto } from "../api/client";
import { useClassRanking, type SetCode } from "../api/queries";
import { classLabel, isStatic } from "../lib/site";
import { nearest } from "../lib/rivals";
import { useLang } from "../state/lang";
import { CarImg } from "./CarImg";
import { Tier } from "./Tier";
import "./Start.css";

const GROUPS = ["gr1", "gr2", "gr3", "gr4"];
/** The API only ranks a class on medium tracks. */
const ranked = (set: SetCode) => (isStatic() ? set : "m");

function TopThree({ group, set, onPick }: { group: string; set: SetCode; onPick(cars: CarSummaryDto[]): void }) {
  const top = (useClassRanking(group, ranked(set)).data ?? []).slice(0, 3);
  if (top.length < 2) return null; // still loading, or nothing to compare
  return (
    <li>
      <button type="button" onClick={() => onPick(top)}>
        <b>{classLabel(group)}</b>
        <span className="muted">{top.map((c) => c.name).join(", ")}</span>
      </button>
    </li>
  );
}

/** No car picked yet: one tap to a full comparison. */
export function StartTop({ set, onPick }: { set: SetCode; onPick(cars: CarSummaryDto[]): void }) {
  const { t } = useLang();
  return (
    <section className="sec">
      <h2>{t.topTitle}</h2>
      <p className="muted">{t.topLead(t.setTracks[ranked(set)])}</p>
      <ul className="start-top">
        {GROUPS.map((g) => <TopThree key={g} group={g} set={set} onPick={onPick} />)}
      </ul>
    </section>
  );
}

/** One car picked: its neighbours in the class ranking, each added in one tap. */
export function Rivals({ car, set, onAdd }: { car: Pick<CarSummaryDto, "id" | "name" | "group">; set: SetCode; onAdd(car: CarSummaryDto): void }) {
  const { t } = useLang();
  const rivals = nearest(useClassRanking(car.group, ranked(set)).data ?? [], car.id);
  if (!rivals.length) return null;
  return (
    <section className="sec">
      <h2>{t.rivalsTitle(car.name)}</h2>
      <p className="muted">{t.rivalsLead(classLabel(car.group), t.setTracks[ranked(set)])}</p>
      <ul className="rivals">
        {rivals.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onAdd(r)}>
              <span className={`pos ${r.tier ?? ""}`}>{r.rank ?? "—"}</span>
              <span className="im"><CarImg id={r.id} /></span>
              <span className="nm"><b>{r.name}</b> <small className="muted">{r.maker}</small></span>
              <Tier tier={r.tier ?? ""} />
              <span className="plus"><span aria-hidden="true">+</span><span className="sr">{t.add}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
