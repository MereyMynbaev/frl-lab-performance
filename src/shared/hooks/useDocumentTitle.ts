import { useEffect } from 'react';

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · FRL Lab` : 'FRL Lab';
  }, [title]);
}
