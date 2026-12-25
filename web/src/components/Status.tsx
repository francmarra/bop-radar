import { API_BASE, ApiError } from "../api/client";
import { isStatic } from "../lib/site";
import { useLang } from "../state/lang";
import "./Status.css";

type Props = { isLoading: boolean; error: unknown; onRetry(): void; children: React.ReactNode; label?: string; action?: React.ReactNode };

/** `action`: a way out of an error that retrying can't fix. */
export function Status({ isLoading, error, onRetry, children, label, action }: Props) {
  const { t } = useLang();
  if (isLoading) {
    return (
      <div role="region" aria-label={label ?? t.loadingCompare} aria-busy="true" className="status muted">
        {t.loading}
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="status panel">
        {!(error instanceof ApiError) || error.status === null ? (
          <>
            <p>{!(error instanceof ApiError) ? t.generic : isStatic() ? t.loadError : t.apiDown(API_BASE)}</p>
            <button type="button" className="btn" onClick={onRetry}>
              {t.retry}
            </button>
          </>
        ) : (
          <>
            <p>{error.info ? t.error(error.info) : error.detail}</p>
            {action}
          </>
        )}
      </div>
    );
  }
  return <>{children}</>;
}
