import { useUpdates, type SetCode } from "../api/queries";
import type { CompareParams } from "../state/useCompareParams";
import { useLang } from "../state/lang";
import "./Controls.css";

type Props = {
  set: SetCode;
  version?: string;
  /** No version to choose while there is nothing to compare. */
  withVersion: boolean;
  /** Versions every picked car has; undefined while unknown. */
  common?: string[];
  /** What "Latest" stands for, once known; `shared`: one of the cars has a newer one. */
  latest?: { version: string; shared: boolean };
  onChange(next: Partial<CompareParams>): void;
};

const SETS: SetCode[] = ["h", "m", "l"];

export function Controls({ set, version, withVersion, common, latest, onChange }: Props) {
  const { t } = useLang();
  // Don't offer a version one of the cars didn't exist in.
  const versions = (useUpdates().data ?? []).map((u) => u.version).filter((v) => !common || common.includes(v));
  const latestLabel = version || !latest ? t.latest() : latest.shared ? t.latestShared(latest.version) : t.latest(latest.version);
  return (
    <div className="controls">
      <fieldset>
        <legend>{t.trackType}</legend>
        <div className="seg">
          {SETS.map((s) => (
            <label key={s}>
              <input type="radio" name="set" value={s} checked={set === s} onChange={() => onChange({ set: s })} />
              {t.sets[s]}
            </label>
          ))}
        </div>
      </fieldset>
      {withVersion && <label className="controls-version">
        {t.version}
        <select value={version ?? ""} onChange={(e) => onChange({ version: e.target.value || undefined })}>
          <option value="">{latestLabel}</option>
          {version && !versions.includes(version) && <option value={version}>{version}</option>}
          {versions.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </label>}
    </div>
  );
}
