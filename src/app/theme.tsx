import { useEffect, type ReactNode } from 'react';

/**
 * Theme shell for the local UI kit.
 *
 * The toolbox is light-only: the Bento look is built from white cards, pastel
 * fills and hairlines on a cool grey ground; a dark counterpart would need its
 * own contrast pass rather than an inversion. `data-theme` stays stamped on the
 * document so checks and stylesheets can read the rendered mode.
 *
 * There is no provider component from a component library any more. The CSS
 * variables live in `src/ui/tokens.css` (imported once from `main.tsx`), so
 * this wrapper only owns the document-level attributes.
 */
export function AppThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    // `color-scheme: light` keeps native form controls and scrollbars light,
    // even when the OS asks for dark.
    document.documentElement.style.colorScheme = 'light';
    document.documentElement.dataset.theme = 'light';
  }, []);

  return <>{children}</>;
}
