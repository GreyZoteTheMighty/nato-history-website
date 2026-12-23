import glossaryData from '../data/glossary.json';
import { SourceLinks } from '../components/SourceLinks';
import { t } from '../lib/strings';
import type { Term } from '../lib/types';
import { PageShell } from './PageShell';

const terms = (glossaryData as Term[]).slice().sort((a, b) => a.term.localeCompare(b.term));

export function GlossaryPage() {
  return (
    <PageShell current="glossary" title={t('page.glossaryTitle')}>
      <dl className="glossary">
        {terms.map((g) => (
          <div key={g.id} id={`term-${g.id}`} className="glossary-entry">
            <dt>{g.term}</dt>
            <dd>
              <p>{g.definition}</p>
              <SourceLinks ids={g.sourceIds} className="page-sources" />
            </dd>
          </div>
        ))}
      </dl>
    </PageShell>
  );
}
