import { useLang } from "../state/lang";

export function Tier({ tier }: { tier: string }) {
  const { t } = useLang();
  const name = t.levels[tier];
  return name ? <span className={`tier ${tier}`} title={name}>{tier}</span> : <>{tier || "—"}</>;
}
