import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { BibliographyPage } from './pages/BibliographyPage';
import { GlossaryPage } from './pages/GlossaryPage';
import { TextVersion } from './pages/TextVersion';
import { installCssTokens } from './lib/tokens';
import './styles/global.css';

installCssTokens();
const root = document.getElementById('root');
if (!root) throw new Error('This page has no #root element');

// Each HTML page names itself with <html data-page="...">.
const page = document.documentElement.dataset.page ?? 'story';
const views: Record<string, () => React.JSX.Element> = {
  story: () => <App />,
  text: () => <TextVersion />,
  glossary: () => <GlossaryPage />,
  bibliography: () => <BibliographyPage />,
};
const View = views[page];
if (!View) throw new Error(`Unknown page '${page}'`);
createRoot(root).render(
  <StrictMode>
    <View />
  </StrictMode>,
);
