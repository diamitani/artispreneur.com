import { IA_SECTIONS, type IaLink, type SectionId, sectionForPath } from './ia';

/** Which core section a page belongs to. Workspace tabs borrow their owner's door. */
export function navigationSection(path: string, tab: string | null): SectionId | null {
  if (path === '/app/workspace') {
    if (['contacts', 'submissions'].includes(tab ?? '')) return 'directory';
    if (tab === 'record') return 'profile';
    if (tab === 'projects') return 'home';
    if (tab === 'catalog') return 'catalog';
  }
  return sectionForPath(path);
}

/** The single most specific sub-link that matches the current page, or null. */
export function activeNavigationHref(links: IaLink[], path: string, tab: string | null): string | null {
  const matching = links.filter((l) => {
    const [p, q] = l.href.split('?');
    if (q) return path === p && new URLSearchParams(q).get('tab') === tab;
    return path === p || (p !== '/app' && path.startsWith(p + '/'));
  });
  return matching.sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null;
}

export function sectionLinks(id: SectionId | null): IaLink[] {
  return IA_SECTIONS.find((s) => s.id === id)?.links ?? [];
}

/** Catalog pages (kept as a named export for existing callers). */
export const CATALOG_LINKS: IaLink[] = sectionLinks('catalog');
