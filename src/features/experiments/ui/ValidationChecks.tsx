import type { ValidationCheck } from '@/shared/api/contracts';
import { CHECK_CATEGORY, CHECK_STATUS } from './labels';

/** Automated pipeline checks: input data, update exchange, action validity, metric computation. */
export function ValidationChecks({ checks }: { checks: ValidationCheck[] }) {
  return (
    <ul className="checks">
      {checks.map((c) => (
        <li key={c.id} className={`check check--${CHECK_STATUS[c.status].tone}`}>
          <span className="check__icon" aria-label={CHECK_STATUS[c.status].label}>
            {CHECK_STATUS[c.status].icon}
          </span>
          <div>
            <div className="check__name">
              {c.name} <small className="muted">· {CHECK_CATEGORY[c.category]}</small>
            </div>
            <small className="muted">{c.details}</small>
          </div>
        </li>
      ))}
    </ul>
  );
}
