import { useEffect } from 'react';

const SITE = 'Trojmiasto Premodern';

// Title of the browser tab.
export function useTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `${page} · ${SITE}` : SITE;
  }, [page]);
}
