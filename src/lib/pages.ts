/** The site's pages: separate HTML files at the site root, so relative links work on GitHub Pages. */
export const PAGES = {
  story: './',
  text: 'text.html',
  glossary: 'glossary.html',
  bibliography: 'bibliography.html',
} as const;

export type PageId = keyof typeof PAGES;

/** Link to one source's entry on the Bibliography page. */
export const sourceHref = (id: string) => `${PAGES.bibliography}#src-${id}`;
