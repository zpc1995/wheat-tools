/**
 * Local styling primitives.
 *
 * `makeStyles` and `mergeClasses` come from Griffel, the same atomic-CSS engine
 * the app used before removing Fluent. Keeping it means the ~97 components that
 * already describe their styles as objects need no rewrite; only the import path
 * changes. `tokens` exposes the local CSS custom properties generated in
 * `tokens.css`, so the visual language no longer depends on Fluent's theme
 * object.
 *
 * `tokens` is a proxy rather than a list of 450 properties: any token name used
 * in a style object maps to `var(--<name>)`, and the value comes from
 * `tokens.css`. Typing it as `Record<string, string>` keeps every call site
 * unchanged.
 */
import { makeStyles, mergeClasses } from '@griffel/react';

export { makeStyles, mergeClasses };

export const tokens: Record<string, string> = new Proxy(
  {},
  {
    get: (_target, property) =>
      typeof property === 'string' ? `var(--${property})` : undefined,
  },
);
