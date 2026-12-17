import { useEffect, type ReactNode } from 'react';
import {
  FluentProvider,
  createLightTheme,
  type BrandVariants,
  type Theme,
} from '@fluentui/react-components';

/**
 * The toolbox is light-only.
 *
 * The soft-plastic ("neumorphism") look is built from raised and inset shadows
 * on a cool grey ground. A dark counterpart is not just an inversion — every
 * shadow has to be redesigned, and the result quickly turns to mud — so the
 * site deliberately ships one palette rather than a broken dark mode.
 *
 * `data-theme` is still stamped on the document so the browser check and any
 * future stylesheet can read the rendered mode; it is always `light`.
 */

/**
 * Brand ramp for the soft blue accent (#4F6BFF at stop 80), in the shape
 * `createLightTheme` expects. Only a light ramp is needed now.
 */
const brandRamp: BrandVariants = {
  10: '#F2F4FF',
  20: '#E3E8FF',
  30: '#CCD5FF',
  40: '#B1BFFF',
  50: '#94A5FF',
  60: '#788CFF',
  70: '#6076FF',
  80: '#4F6BFF',
  90: '#3D53E6',
  100: '#2E41C7',
  110: '#2433A8',
  120: '#1B2785',
  130: '#121D63',
  140: '#0A1347',
  150: '#050B33',
  160: '#02061F',
};

const baseTheme = createLightTheme(brandRamp);

/**
 * Overrides that make Fluent's neutral layer match the neumorphic ground.
 *
 * Without these, panels and inputs stay pure white on the #E8EBF2 page and the
 * raised cards look like stickers instead of part of the surface. The brand
 * states (hover, focus, pressed) still come from `createLightTheme`, so they
 * stay internally consistent and were not hand-picked.
 */
export const lightTheme: Theme = {
  ...baseTheme,
  colorNeutralBackground1: '#EEF1F8',
  colorNeutralBackground1Hover: '#E8ECF5',
  colorNeutralBackground1Pressed: '#E1E6F1',
  colorNeutralBackground1Selected: '#E6EAF4',
  colorNeutralBackground2: '#E8EBF2',
  colorNeutralBackground2Hover: '#E3E8F1',
  colorNeutralBackground2Pressed: '#DDE3EF',
  colorNeutralBackground2Selected: '#E1E6F2',
  colorNeutralBackground3: '#E2E6EF',
  colorNeutralBackground3Hover: '#DCE1EC',
  colorNeutralBackground3Pressed: '#D6DCE9',
  colorNeutralBackground3Selected: '#DAE0ED',
  colorNeutralBackground4: '#DDE2ED',
  colorNeutralBackground4Hover: '#D7DDEA',
  colorNeutralBackground4Pressed: '#D1D8E6',
  colorNeutralBackground4Selected: '#D4DBE8',
  colorNeutralBackground5: '#D7DDE9',
  colorNeutralBackground6: '#D1D8E6',
  colorNeutralBackgroundDisabled: '#E2E6EF',
  colorNeutralForeground1: '#2A2F3D',
  colorNeutralForeground1Hover: '#1F2430',
  colorNeutralForeground1Pressed: '#171B25',
  colorNeutralForeground2: '#3F4658',
  colorNeutralForeground2Hover: '#2A2F3D',
  colorNeutralForeground2Pressed: '#1F2430',
  colorNeutralForeground3: '#5A6175',
  colorNeutralForeground3Hover: '#3F4658',
  colorNeutralForeground3Pressed: '#2A2F3D',
  colorNeutralForeground4: '#7C8397',
  colorNeutralForegroundDisabled: '#9AA1B4',
  colorNeutralStroke1: '#C5CCDD',
  colorNeutralStroke1Hover: '#B7C0D4',
  colorNeutralStroke1Pressed: '#A8B2C9',
  colorNeutralStroke1Selected: '#AEB8CE',
  colorNeutralStroke2: '#D5DBE8',
  colorNeutralStroke3: '#E1E6F1',
  colorNeutralStrokeAccessible: '#8A92A8',
  colorNeutralStrokeAccessibleHover: '#757E96',
  colorNeutralStrokeAccessiblePressed: '#626B84',
  colorSubtleBackground: 'transparent',
  colorSubtleBackgroundHover: 'rgba(120, 135, 160, 0.10)',
  colorSubtleBackgroundPressed: 'rgba(120, 135, 160, 0.16)',
  colorSubtleBackgroundSelected: 'rgba(79, 107, 255, 0.12)',
  colorSubtleBackgroundLightAlphaHover: 'rgba(120, 135, 160, 0.10)',
  colorSubtleBackgroundLightAlphaPressed: 'rgba(120, 135, 160, 0.16)',
  colorSubtleBackgroundLightAlphaSelected: 'rgba(79, 107, 255, 0.12)',
};

export function AppThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    // `color-scheme: light` keeps native form controls and scrollbars light to
    // match the single palette, even when the OS prefers dark.
    document.documentElement.style.colorScheme = 'light';
    document.documentElement.dataset.theme = 'light';
  }, []);

  return (
    <FluentProvider theme={lightTheme} style={{ height: '100%' }}>
      {children}
    </FluentProvider>
  );
}
