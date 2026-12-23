import { nameOf } from '../lib/membership';
import { t } from '../lib/strings';

interface Props {
  ids: string[];
  /** Date the names are given for (West Germany before 1990). */
  date: string;
  label: string;
  onOpen: (id: string, opener: HTMLElement) => void;
}

/**
 * Countries as buttons: the keyboard and screen-reader route to every country card,
 * so no country is reachable only by clicking its shape (brief, Accessibility).
 */
export function CountryList({ ids, date, label, onOpen }: Props) {
  return (
    <ul className="card-countries" aria-label={label}>
      {ids.map((id) => {
        const name = nameOf(id, date);
        return (
          <li key={id}>
            <button
              type="button"
              className="chip"
              aria-label={t('card.openCountry', { name })}
              onClick={(e) => onOpen(id, e.currentTarget)}
            >
              {name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
