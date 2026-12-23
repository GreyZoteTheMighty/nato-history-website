import raw from '../data/strings.json';

type Key = Exclude<keyof typeof raw, 'months'>;

/** A visible string from strings.json, with {placeholders} filled in. Fails on an unknown placeholder. */
export function t(key: Key, vars: Record<string, string | number> = {}): string {
  const s = raw[key];
  return s.replace(/\{(\w+)\}/g, (_, k: string) => {
    if (!(k in vars)) throw new Error(`String '${key}' needs a value for {${k}}`);
    return String(vars[k]);
  });
}

/**
 * Like t(), but a placeholder can be filled with anything (a link, say): returns the text
 * cut into pieces around the filled values, ready to render. Fails on an unknown placeholder.
 */
export function tParts<T>(key: Key, vars: Record<string, T>): (string | T)[] {
  const out: (string | T)[] = [];
  raw[key].split(/(\{\w+\})/).forEach((piece) => {
    const m = /^\{(\w+)\}$/.exec(piece);
    if (!m) { if (piece) out.push(piece); return; }
    if (!(m[1] in vars)) throw new Error(`String '${key}' needs a value for {${m[1]}}`);
    out.push(vars[m[1]]);
  });
  return out;
}

/** "9 May 1955" from "1955-05-09";"May 1955" from "1955-05"; "1955" from "1955". */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!m) return y;
  const month = raw.months[Number(m) - 1];
  return d ? `${Number(d)} ${month} ${y}` : `${month} ${y}`;
}

/** "9 May" from "1955-05-09" (the card shows the year separately, large). */
export function formatDayMonth(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${Number(d)} ${raw.months[Number(m) - 1]}`;
}

/** "A", "A and B", "A, B and C". */
export function listNames(names: string[]): string {
  return listItems(names).join('');
}

/** listNames() for items that are not plain text (links): the items with separators between. */
export function listItems<T>(items: T[]): (string | T)[] {
  return items.flatMap((item, i) => [
    ...(i === 0 ? [] : i === items.length - 1 ? [` ${raw['list.and']} `] : [', ']),
    item,
  ]);
}
