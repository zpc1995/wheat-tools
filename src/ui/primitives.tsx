/**
 * Local substitutes for the Fluent UI components this app used to import.
 *
 * The public API deliberately mirrors the Fluent v9 props that the tools were
 * written against (`appearance`, `size`, `icon`, `as`, `relationship`, …) so
 * that call sites only have to change their import path. Visually they follow
 * the soft-plastic language defined in `styles/global.css`: cool grey grounds,
 * rounded corners, raised/inset shadows and the brand blue `#4F6BFF`.
 *
 * Only a handful of components need stable, style-independent class names for
 * tests and browser scripts (`ui-btn`, `ui-badge`, `ui-messagebar`,
 * `ui-caption1`, `ui-subtitle1`, `ui-title2`, `ui-text`). Every component merges
 * a caller-provided `className` last so local overrides keep working.
 */
import {
  Children,
  cloneElement,
  createElement,
  isValidElement,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
} from 'react';
import { CircleCheck, CircleX, Info, TriangleAlert } from 'lucide-react';
import { makeStyles, mergeClasses, tokens } from './styling';

/* -------------------------------------------------------------------------- */
/* Shared soft-plastic building blocks                                        */
/* -------------------------------------------------------------------------- */

const FOCUS_OUTLINE = `2px solid ${tokens.colorBrandStroke1}`;
const SHADOW_RAISED_SM =
  '3px 3px 8px rgba(163, 177, 198, 0.42), -3px -3px 8px rgba(255, 255, 255, 0.85)';
const SHADOW_RAISED_MD =
  '4px 4px 10px rgba(163, 177, 198, 0.46), -4px -4px 10px rgba(255, 255, 255, 0.9)';
const SHADOW_INSET = 'var(--wt-inset-shadow-strong)';

/* -------------------------------------------------------------------------- */
/* Text                                                                       */
/* -------------------------------------------------------------------------- */

export type TextSize = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 1000;
export type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold';
export type TextFont = 'base' | 'monospace' | 'numeric';
export type TextAlign = 'start' | 'center' | 'end' | 'justify';

export interface TextProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Render as a different element (e.g. `h2`, `p`). Defaults to `span`. */
  as?: keyof JSX.IntrinsicElements;
  size?: TextSize | number;
  weight?: TextWeight;
  font?: TextFont;
  align?: TextAlign;
  block?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  truncate?: boolean;
  wrap?: boolean;
  children?: ReactNode;
}

export type Caption1Props = TextProps;
export type Subtitle1Props = TextProps;
export type Title2Props = TextProps;

const useTextStyles = makeStyles({
  root: {
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    fontWeight: tokens.fontWeightRegular,
    color: 'inherit',
    display: 'inline',
    whiteSpace: 'normal',
    overflow: 'visible',
    textOverflow: 'clip',
  },
  size100: { fontSize: tokens.fontSizeBase100, lineHeight: tokens.lineHeightBase100 },
  size200: { fontSize: tokens.fontSizeBase200, lineHeight: tokens.lineHeightBase200 },
  size300: { fontSize: tokens.fontSizeBase300, lineHeight: tokens.lineHeightBase300 },
  size400: { fontSize: tokens.fontSizeBase400, lineHeight: tokens.lineHeightBase400 },
  size500: { fontSize: tokens.fontSizeBase500, lineHeight: tokens.lineHeightBase500 },
  size600: { fontSize: tokens.fontSizeBase600, lineHeight: tokens.lineHeightBase600 },
  size700: { fontSize: tokens.fontSizeHero700, lineHeight: tokens.lineHeightHero700 },
  size800: { fontSize: tokens.fontSizeHero800, lineHeight: tokens.lineHeightHero800 },
  size900: { fontSize: tokens.fontSizeHero900, lineHeight: tokens.lineHeightHero900 },
  size1000: { fontSize: tokens.fontSizeHero1000, lineHeight: tokens.lineHeightHero1000 },
  weightRegular: { fontWeight: tokens.fontWeightRegular },
  weightMedium: { fontWeight: tokens.fontWeightMedium },
  weightSemibold: { fontWeight: tokens.fontWeightSemibold },
  weightBold: { fontWeight: tokens.fontWeightBold },
  fontBase: { fontFamily: tokens.fontFamilyBase },
  fontMonospace: { fontFamily: tokens.fontFamilyMonospace },
  fontNumeric: { fontFamily: tokens.fontFamilyNumeric },
  alignStart: { textAlign: 'start' },
  alignCenter: { textAlign: 'center' },
  alignEnd: { textAlign: 'end' },
  alignJustify: { textAlign: 'justify' },
  block: { display: 'block' },
  italic: { fontStyle: 'italic' },
  underline: { textDecorationLine: 'underline' },
  strikethrough: { textDecorationLine: 'line-through' },
  truncate: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  nowrap: { whiteSpace: 'nowrap', overflow: 'hidden' },
  // Fluent's typography presets. Applied after the base Text styles so a
  // preset's size/weight wins unless the caller passes a className.
  caption1: {
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    fontWeight: tokens.fontWeightRegular,
  },
  subtitle1: {
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase500,
    lineHeight: tokens.lineHeightBase500,
    fontWeight: tokens.fontWeightSemibold,
  },
  title2: {
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeHero700,
    lineHeight: tokens.lineHeightHero700,
    fontWeight: tokens.fontWeightSemibold,
  },
});

type TextStyles = ReturnType<typeof useTextStyles>;
type TextPreset = 'caption1' | 'subtitle1' | 'title2';

const textSizeClass: Record<number, keyof TextStyles> = {
  100: 'size100',
  200: 'size200',
  300: 'size300',
  400: 'size400',
  500: 'size500',
  600: 'size600',
  700: 'size700',
  800: 'size800',
  900: 'size900',
  1000: 'size1000',
};

const textWeightClass: Record<TextWeight, keyof TextStyles> = {
  regular: 'weightRegular',
  medium: 'weightMedium',
  semibold: 'weightSemibold',
  bold: 'weightBold',
};

const textFontClass: Record<TextFont, keyof TextStyles> = {
  base: 'fontBase',
  monospace: 'fontMonospace',
  numeric: 'fontNumeric',
};

const textAlignClass: Record<TextAlign, keyof TextStyles> = {
  start: 'alignStart',
  center: 'alignCenter',
  end: 'alignEnd',
  justify: 'alignJustify',
};

const textPresetClass: Record<TextPreset, keyof TextStyles> = {
  caption1: 'caption1',
  subtitle1: 'subtitle1',
  title2: 'title2',
};

interface TextImplProps extends TextProps {
  baseClass: string;
  preset?: TextPreset;
}

function TextImpl({
  baseClass,
  preset,
  as = 'span',
  size = 300,
  weight = 'regular',
  font = 'base',
  align = 'start',
  block = false,
  italic = false,
  underline = false,
  strikethrough = false,
  truncate = false,
  wrap = true,
  className,
  style,
  children,
  ...rest
}: TextImplProps) {
  const styles = useTextStyles();
  const classes = mergeClasses(
    baseClass,
    styles.root,
    styles[textSizeClass[size] ?? 'size300'],
    styles[textWeightClass[weight]],
    styles[textFontClass[font]],
    styles[textAlignClass[align]],
    preset ? styles[textPresetClass[preset]] : undefined,
    block && styles.block,
    italic && styles.italic,
    underline && styles.underline,
    strikethrough && styles.strikethrough,
    truncate && styles.truncate,
    !wrap && styles.nowrap,
    className,
  );
  return createElement(as as string, { ...rest, className: classes, style }, children);
}

export function Text(props: TextProps) {
  return <TextImpl baseClass="ui-text" {...props} />;
}

export function Caption1(props: Caption1Props) {
  return <TextImpl baseClass="ui-caption1" preset="caption1" {...props} />;
}

export function Subtitle1(props: Subtitle1Props) {
  return <TextImpl baseClass="ui-subtitle1" preset="subtitle1" {...props} />;
}

export function Title2(props: Title2Props) {
  return <TextImpl baseClass="ui-title2" preset="title2" {...props} />;
}

/* -------------------------------------------------------------------------- */
/* Button                                                                     */
/* -------------------------------------------------------------------------- */

export type ButtonAppearance = 'primary' | 'secondary' | 'subtle' | 'outline' | 'transparent';
export type ButtonSize = 'small' | 'medium' | 'large';
export type ButtonShape = 'rounded' | 'circular' | 'square';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `a` renders an anchor and forwards href/target/rel (and the other link attrs). */
  as?: 'button' | 'a';
  appearance?: ButtonAppearance;
  size?: ButtonSize;
  shape?: ButtonShape;
  icon?: ReactNode;
  iconPosition?: 'before' | 'after';
  href?: string;
  target?: string;
  rel?: string;
  download?: string | boolean;
}

const useButtonStyles = makeStyles({
  root: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    gap: '6px',
    minWidth: '0',
    margin: '0',
    padding: '0 14px',
    border: '1px solid transparent',
    borderRadius: '10px',
    fontFamily: tokens.fontFamilyBase,
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase300,
    lineHeight: '1.2',
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
    textDecorationLine: 'none',
    userSelect: 'none',
    cursor: 'pointer',
    outlineStyle: 'none',
    transitionProperty: 'background-color, border-color, color, box-shadow',
    transitionDuration: '140ms',
    transitionTimingFunction: 'ease',
    ':focus-visible': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
    },
    '@media (prefers-reduced-motion: reduce)': {
      transitionDuration: '0.01ms',
    },
  },
  primary: {
    backgroundColor: tokens.colorBrandBackground,
    color: tokens.colorNeutralForegroundOnBrand,
    border: '1px solid transparent',
    boxShadow:
      '0 6px 16px rgba(79, 107, 255, 0.32), 0 1px 2px rgba(79, 107, 255, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
    '&:hover:not(:disabled):not([aria-disabled="true"])': {
      backgroundColor: tokens.colorBrandBackgroundHover,
      boxShadow:
        '0 8px 20px rgba(79, 107, 255, 0.38), 0 1px 2px rgba(79, 107, 255, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
    },
    '&:active:not(:disabled):not([aria-disabled="true"])': {
      backgroundColor: '#3D4DFF',
      boxShadow: 'inset 2px 2px 5px rgba(20, 32, 110, 0.38)',
    },
  },
  secondary: {
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    border: '1px solid rgba(163, 177, 198, 0.62)',
    boxShadow: SHADOW_RAISED_SM,
    '&:hover:not(:disabled):not([aria-disabled="true"])': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
      borderTopColor: tokens.colorNeutralStroke1Hover,
      borderRightColor: tokens.colorNeutralStroke1Hover,
      borderBottomColor: tokens.colorNeutralStroke1Hover,
      borderLeftColor: tokens.colorNeutralStroke1Hover,
      boxShadow: SHADOW_RAISED_MD,
    },
    '&:active:not(:disabled):not([aria-disabled="true"])': {
      backgroundColor: tokens.colorNeutralBackground1Pressed,
      boxShadow: SHADOW_INSET,
    },
  },
  subtle: {
    backgroundColor: 'transparent',
    color: tokens.colorNeutralForeground2,
    border: '1px solid transparent',
    boxShadow: 'none',
    '&:hover:not(:disabled):not([aria-disabled="true"])': {
      backgroundColor: tokens.colorSubtleBackgroundHover,
      color: tokens.colorNeutralForeground1Hover,
    },
    '&:active:not(:disabled):not([aria-disabled="true"])': {
      backgroundColor: tokens.colorSubtleBackgroundPressed,
      color: tokens.colorNeutralForeground1Pressed,
    },
  },
  outline: {
    backgroundColor: 'transparent',
    color: tokens.colorNeutralForeground1,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    boxShadow: 'none',
    '&:hover:not(:disabled):not([aria-disabled="true"])': {
      backgroundColor: tokens.colorSubtleBackgroundHover,
      borderTopColor: tokens.colorNeutralStroke1Hover,
      borderRightColor: tokens.colorNeutralStroke1Hover,
      borderBottomColor: tokens.colorNeutralStroke1Hover,
      borderLeftColor: tokens.colorNeutralStroke1Hover,
    },
    '&:active:not(:disabled):not([aria-disabled="true"])': {
      backgroundColor: tokens.colorSubtleBackgroundPressed,
      boxShadow: SHADOW_INSET,
    },
  },
  small: {
    height: '28px',
    minHeight: '28px',
    padding: '0 10px',
    fontSize: tokens.fontSizeBase200,
    gap: '4px',
    borderRadius: '8px',
  },
  medium: {
    height: '34px',
    minHeight: '34px',
    padding: '0 14px',
    fontSize: tokens.fontSizeBase300,
    gap: '6px',
    borderRadius: '10px',
  },
  large: {
    height: '42px',
    minHeight: '42px',
    padding: '0 18px',
    fontSize: tokens.fontSizeBase400,
    gap: '8px',
    borderRadius: '12px',
  },
  iconOnly: {
    padding: '0',
    gap: '0',
  },
  iconOnlySmall: { width: '28px', minWidth: '28px' },
  iconOnlyMedium: { width: '34px', minWidth: '34px' },
  iconOnlyLarge: { width: '42px', minWidth: '42px' },
  circular: { borderRadius: '999px' },
  square: { borderRadius: '6px' },
  disabled: {
    opacity: '0.55',
    boxShadow: 'none',
    cursor: 'not-allowed',
  },
  label: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
    lineHeight: '1',
    width: '1em',
    height: '1em',
    '& svg': {
      width: '1em',
      height: '1em',
      display: 'block',
    },
  },
  iconSmall: { fontSize: '16px' },
  iconMedium: { fontSize: '18px' },
  iconLarge: { fontSize: '20px' },
});

type ButtonStyles = ReturnType<typeof useButtonStyles>;

const buttonAppearanceClass: Record<ButtonAppearance, keyof ButtonStyles> = {
  primary: 'primary',
  secondary: 'secondary',
  subtle: 'subtle',
  outline: 'outline',
  transparent: 'subtle',
};

const buttonSizeClass: Record<ButtonSize, keyof ButtonStyles> = {
  small: 'small',
  medium: 'medium',
  large: 'large',
};

const buttonShapeClass: Record<ButtonShape, keyof ButtonStyles | undefined> = {
  rounded: undefined,
  circular: 'circular',
  square: 'square',
};

const buttonIconOnlySizeClass: Record<ButtonSize, keyof ButtonStyles> = {
  small: 'iconOnlySmall',
  medium: 'iconOnlyMedium',
  large: 'iconOnlyLarge',
};

const buttonIconSizeClass: Record<ButtonSize, keyof ButtonStyles> = {
  small: 'iconSmall',
  medium: 'iconMedium',
  large: 'iconLarge',
};

export function Button({
  as = 'button',
  appearance = 'secondary',
  size = 'medium',
  shape = 'rounded',
  icon,
  iconPosition = 'before',
  className,
  style,
  children,
  disabled = false,
  type = 'button',
  href,
  target,
  rel,
  download,
  onClick,
  tabIndex,
  ...rest
}: ButtonProps) {
  const styles = useButtonStyles();
  const hasChildren =
    children !== undefined && children !== null && children !== false && children !== '';
  const iconOnly = Boolean(icon) && !hasChildren;
  const shapeClass = buttonShapeClass[shape];

  const classes = mergeClasses(
    'ui-btn',
    styles.root,
    styles[buttonSizeClass[size]],
    iconOnly && styles.iconOnly,
    iconOnly && styles[buttonIconOnlySizeClass[size]],
    shapeClass ? styles[shapeClass] : undefined,
    styles[buttonAppearanceClass[appearance]],
    disabled && styles.disabled,
    className,
  );

  const content = (
    <>
      {icon && iconPosition === 'before' ? (
        <span
          className={mergeClasses(styles.icon, styles[buttonIconSizeClass[size]])}
          aria-hidden="true"
        >
          {icon}
        </span>
      ) : null}
      {hasChildren ? <span className={styles.label}>{children}</span> : null}
      {icon && iconPosition === 'after' ? (
        <span
          className={mergeClasses(styles.icon, styles[buttonIconSizeClass[size]])}
          aria-hidden="true"
        >
          {icon}
        </span>
      ) : null}
    </>
  );

  if (as === 'a') {
    const anchorProps: AnchorHTMLAttributes<HTMLAnchorElement> = {
      ...(rest as AnchorHTMLAttributes<HTMLAnchorElement>),
      className: classes,
      style,
      href,
      target,
      rel,
      download,
      tabIndex: disabled ? -1 : tabIndex,
      'aria-disabled': disabled ? true : undefined,
      onClick: (event) => {
        if (disabled) {
          event.preventDefault();
          return;
        }
        (onClick as MouseEventHandler<HTMLAnchorElement> | undefined)?.(event);
      },
    };
    return <a {...anchorProps}>{content}</a>;
  }

  return (
    <button
      {...rest}
      type={type}
      className={classes}
      style={style}
      disabled={disabled}
      onClick={onClick}
      tabIndex={tabIndex}
    >
      {content}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Badge                                                                      */
/* -------------------------------------------------------------------------- */

export type BadgeAppearance = 'tint' | 'filled' | 'outline' | 'ghost';
export type BadgeColor =
  | 'brand'
  | 'danger'
  | 'important'
  | 'informative'
  | 'severe'
  | 'subtle'
  | 'success'
  | 'warning';
export type BadgeSize = 'tiny' | 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
export type BadgeShape = 'rounded' | 'circular' | 'square';

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'> {
  appearance?: BadgeAppearance;
  color?: BadgeColor;
  size?: BadgeSize;
  shape?: BadgeShape;
  icon?: ReactNode;
  iconPosition?: 'before' | 'after';
  children?: ReactNode;
}

interface BadgePalette {
  tintBg: string;
  tintFg: string;
  tintBorder: string;
  filledBg: string;
  filledFg: string;
  filledShadow: string;
  outlineFg: string;
  outlineBorder: string;
}

const BADGE_PALETTE: Record<BadgeColor, BadgePalette> = {
  brand: {
    tintBg: '#E9EDFF',
    tintFg: '#3D4DFF',
    tintBorder: 'rgba(79, 107, 255, 0.28)',
    filledBg: '#4F6BFF',
    filledFg: '#FFFFFF',
    filledShadow: '0 3px 8px rgba(79, 107, 255, 0.28)',
    outlineFg: '#3D4DFF',
    outlineBorder: 'rgba(79, 107, 255, 0.6)',
  },
  informative: {
    tintBg: '#E7EBF3',
    tintFg: '#4B5568',
    tintBorder: 'rgba(163, 177, 198, 0.5)',
    filledBg: '#5A6175',
    filledFg: '#FFFFFF',
    filledShadow: '0 3px 8px rgba(90, 97, 117, 0.26)',
    outlineFg: '#4B5568',
    outlineBorder: 'rgba(163, 177, 198, 0.9)',
  },
  success: {
    tintBg: '#E9F7EA',
    tintFg: '#0E700E',
    tintBorder: 'rgba(16, 124, 16, 0.25)',
    filledBg: '#107C10',
    filledFg: '#FFFFFF',
    filledShadow: '0 3px 8px rgba(16, 124, 16, 0.26)',
    outlineFg: '#0E700E',
    outlineBorder: 'rgba(16, 124, 16, 0.55)',
  },
  warning: {
    tintBg: '#FFF6DF',
    tintFg: '#817400',
    tintBorder: 'rgba(234, 163, 0, 0.35)',
    filledBg: '#F7D154',
    filledFg: '#3D3200',
    filledShadow: '0 3px 8px rgba(234, 163, 0, 0.28)',
    outlineFg: '#817400',
    outlineBorder: 'rgba(234, 163, 0, 0.65)',
  },
  danger: {
    tintBg: '#FDECEE',
    tintFg: '#BC2F32',
    tintBorder: 'rgba(209, 52, 56, 0.28)',
    filledBg: '#D13438',
    filledFg: '#FFFFFF',
    filledShadow: '0 3px 8px rgba(209, 52, 56, 0.28)',
    outlineFg: '#BC2F32',
    outlineBorder: 'rgba(209, 52, 56, 0.6)',
  },
  important: {
    tintBg: '#3F4658',
    tintFg: '#F4F6FB',
    tintBorder: 'rgba(42, 47, 61, 0.6)',
    filledBg: '#2A2F3D',
    filledFg: '#FFFFFF',
    filledShadow: '0 3px 8px rgba(42, 47, 61, 0.28)',
    outlineFg: '#2A2F3D',
    outlineBorder: 'rgba(42, 47, 61, 0.7)',
  },
  severe: {
    tintBg: '#FDF3EC',
    tintFg: '#C43501',
    tintBorder: 'rgba(218, 59, 1, 0.28)',
    filledBg: '#DA3B01',
    filledFg: '#FFFFFF',
    filledShadow: '0 3px 8px rgba(218, 59, 1, 0.28)',
    outlineFg: '#C43501',
    outlineBorder: 'rgba(218, 59, 1, 0.6)',
  },
  subtle: {
    tintBg: '#EDF0F7',
    tintFg: '#5A6175',
    tintBorder: 'rgba(163, 177, 198, 0.45)',
    filledBg: '#D7DDE9',
    filledFg: '#2A2F3D',
    filledShadow: '0 3px 8px rgba(163, 177, 198, 0.25)',
    outlineFg: '#5A6175',
    outlineBorder: 'rgba(163, 177, 198, 0.8)',
  },
};

function badgeAppearanceStyle(appearance: BadgeAppearance, palette: BadgePalette): CSSProperties {
  switch (appearance) {
    case 'outline':
      return {
        backgroundColor: 'transparent',
        color: palette.outlineFg,
        border: `1px solid ${palette.outlineBorder}`,
        boxShadow: 'none',
      };
    case 'ghost':
      return {
        backgroundColor: 'transparent',
        color: palette.tintFg,
        border: '1px solid transparent',
        boxShadow: 'none',
      };
    case 'filled':
      return {
        backgroundColor: palette.filledBg,
        color: palette.filledFg,
        border: '1px solid transparent',
        boxShadow: palette.filledShadow,
      };
    case 'tint':
    default:
      return {
        backgroundColor: palette.tintBg,
        color: palette.tintFg,
        border: `1px solid ${palette.tintBorder}`,
        boxShadow: '1px 2px 5px rgba(163, 177, 198, 0.22)',
      };
  }
}

const useBadgeStyles = makeStyles({
  root: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    gap: '4px',
    height: '22px',
    minWidth: '22px',
    padding: '0 8px',
    borderRadius: '999px',
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: '1',
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
    flex: 'none',
  },
  tiny: { height: '16px', minWidth: '16px', padding: '0 5px', fontSize: '10px', gap: '2px' },
  extraSmall: {
    height: '18px',
    minWidth: '18px',
    padding: '0 6px',
    fontSize: '10px',
    gap: '3px',
  },
  small: {
    height: '18px',
    minWidth: '18px',
    padding: '0 6px',
    fontSize: '10px',
    gap: '3px',
  },
  medium: {
    height: '22px',
    minWidth: '22px',
    padding: '0 8px',
    fontSize: tokens.fontSizeBase200,
    gap: '4px',
  },
  large: {
    height: '28px',
    minWidth: '28px',
    padding: '0 11px',
    fontSize: tokens.fontSizeBase300,
    gap: '5px',
  },
  extraLarge: {
    height: '34px',
    minWidth: '34px',
    padding: '0 14px',
    fontSize: tokens.fontSizeBase400,
    gap: '6px',
  },
  rounded: { borderRadius: '8px' },
  circular: { borderRadius: '999px' },
  square: { borderRadius: '3px' },
  icon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
    fontSize: '1em',
    lineHeight: '1',
    width: '1em',
    height: '1em',
    '& svg': {
      width: '1em',
      height: '1em',
      display: 'block',
    },
  },
  label: {
    display: 'inline-flex',
    alignItems: 'center',
  },
});

type BadgeStyles = ReturnType<typeof useBadgeStyles>;

const badgeSizeClass: Record<BadgeSize, keyof BadgeStyles> = {
  tiny: 'tiny',
  'extra-small': 'extraSmall',
  small: 'small',
  medium: 'medium',
  large: 'large',
  'extra-large': 'extraLarge',
};

const badgeShapeClass: Record<BadgeShape, keyof BadgeStyles> = {
  rounded: 'rounded',
  circular: 'circular',
  square: 'square',
};

export function Badge({
  appearance = 'filled',
  color = 'brand',
  size = 'medium',
  shape = 'circular',
  icon,
  iconPosition = 'before',
  className,
  style,
  children,
  ...rest
}: BadgeProps) {
  const styles = useBadgeStyles();
  const palette = BADGE_PALETTE[color] ?? BADGE_PALETTE.brand;
  const classes = mergeClasses(
    'ui-badge',
    styles.root,
    styles[badgeSizeClass[size] ?? 'medium'],
    styles[badgeShapeClass[shape] ?? 'circular'],
    className,
  );
  const appearanceStyle = badgeAppearanceStyle(appearance, palette);
  const hasChildren = children !== undefined && children !== null && children !== false;

  return (
    <span {...rest} className={classes} style={{ ...appearanceStyle, ...style }}>
      {icon && iconPosition === 'before' ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {hasChildren ? <span className={styles.label}>{children}</span> : null}
      {icon && iconPosition === 'after' ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Divider                                                                    */
/* -------------------------------------------------------------------------- */

export type DividerAppearance = 'default' | 'subtle' | 'strong' | 'brand';

export interface DividerProps extends HTMLAttributes<HTMLDivElement> {
  appearance?: DividerAppearance;
  alignContent?: 'start' | 'center' | 'end';
  inset?: boolean;
  vertical?: boolean;
  children?: ReactNode;
}

const useDividerStyles = makeStyles({
  horizontal: {
    width: '100%',
    height: '1px',
    flex: 'none',
    margin: '0',
    padding: '0',
    border: '0',
    backgroundColor: tokens.colorNeutralStroke2,
  },
  vertical: {
    width: '1px',
    minHeight: '1em',
    flex: 'none',
    alignSelf: 'stretch',
    margin: '0',
    padding: '0',
    border: '0',
    backgroundColor: tokens.colorNeutralStroke2,
  },
  subtle: { backgroundColor: tokens.colorNeutralStroke3 },
  strong: { backgroundColor: tokens.colorNeutralStroke1 },
  brand: { backgroundColor: tokens.colorBrandStroke1 },
  inset: { marginLeft: '12px', marginRight: '12px' },
  insetVertical: { marginTop: '4px', marginBottom: '4px' },
  withContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    width: '100%',
    height: 'auto',
    backgroundColor: 'transparent',
  },
  line: {
    flex: '1 1 auto',
    height: '1px',
    backgroundColor: tokens.colorNeutralStroke2,
  },
  content: {
    flex: 'none',
    color: tokens.colorNeutralForeground3,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    whiteSpace: 'nowrap',
  },
  alignStart: { justifyContent: 'flex-start' },
  alignCenter: { justifyContent: 'center' },
  alignEnd: { justifyContent: 'flex-end' },
});

type DividerStyles = ReturnType<typeof useDividerStyles>;

const dividerAppearanceClass: Record<DividerAppearance, keyof DividerStyles | undefined> = {
  default: undefined,
  subtle: 'subtle',
  strong: 'strong',
  brand: 'brand',
};

const dividerAlignClass: Record<'start' | 'center' | 'end', keyof DividerStyles> = {
  start: 'alignStart',
  center: 'alignCenter',
  end: 'alignEnd',
};

export function Divider({
  appearance = 'default',
  alignContent = 'center',
  inset = false,
  vertical = false,
  className,
  style,
  children,
  role = 'separator',
  'aria-orientation': ariaOrientation,
  ...rest
}: DividerProps) {
  const styles = useDividerStyles();
  const appearanceClass = dividerAppearanceClass[appearance];
  const hasContent = children !== undefined && children !== null && children !== false && !vertical;

  if (hasContent) {
    const classes = mergeClasses(
      'ui-divider',
      styles.withContent,
      styles[dividerAlignClass[alignContent]],
      inset && styles.inset,
      className,
    );
    return (
      <div
        {...rest}
        role={role}
        aria-orientation={ariaOrientation ?? 'horizontal'}
        className={classes}
        style={style}
      >
        <span
          className={mergeClasses(styles.line, appearanceClass ? styles[appearanceClass] : undefined)}
          aria-hidden="true"
        />
        <span className={styles.content}>{children}</span>
        <span
          className={mergeClasses(styles.line, appearanceClass ? styles[appearanceClass] : undefined)}
          aria-hidden="true"
        />
      </div>
    );
  }

  const classes = mergeClasses(
    'ui-divider',
    vertical ? styles.vertical : styles.horizontal,
    appearanceClass ? styles[appearanceClass] : undefined,
    inset && (vertical ? styles.insetVertical : styles.inset),
    className,
  );

  return (
    <div
      {...rest}
      role={role}
      aria-orientation={ariaOrientation ?? (vertical ? 'vertical' : 'horizontal')}
      className={classes}
      style={style}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

export type CardAppearance = 'filled' | 'filled-alternative' | 'outline' | 'subtle';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  appearance?: CardAppearance;
  orientation?: 'vertical' | 'horizontal';
  children?: ReactNode;
}

const useCardStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    boxSizing: 'border-box',
    gap: '8px',
    minWidth: '0',
    padding: '16px 18px',
    borderRadius: '18px',
    border: '1px solid rgba(163, 177, 198, 0.38)',
    backgroundColor: tokens.colorNeutralBackground1,
    color: 'inherit',
    boxShadow:
      '6px 6px 14px rgba(163, 177, 198, 0.38), -6px -6px 14px rgba(255, 255, 255, 0.82)',
  },
  horizontal: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filledAlternative: {
    backgroundColor: tokens.colorNeutralBackground2,
  },
  outline: {
    backgroundColor: 'transparent',
    boxShadow: 'none',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  subtle: {
    backgroundColor: 'transparent',
    boxShadow: 'none',
    border: '1px solid transparent',
  },
});

type CardStyles = ReturnType<typeof useCardStyles>;

const cardAppearanceClass: Record<CardAppearance, keyof CardStyles | undefined> = {
  filled: undefined,
  'filled-alternative': 'filledAlternative',
  outline: 'outline',
  subtle: 'subtle',
};

export function Card({
  appearance = 'filled',
  orientation = 'vertical',
  className,
  style,
  children,
  ...rest
}: CardProps) {
  const styles = useCardStyles();
  const appearanceClass = cardAppearanceClass[appearance];
  const classes = mergeClasses(
    'ui-card',
    styles.root,
    orientation === 'horizontal' && styles.horizontal,
    appearanceClass ? styles[appearanceClass] : undefined,
    className,
  );
  return (
    <div {...rest} className={classes} style={style}>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Spinner                                                                    */
/* -------------------------------------------------------------------------- */

export type SpinnerSize =
  | 'extra-tiny'
  | 'tiny'
  | 'extra-small'
  | 'small'
  | 'medium'
  | 'large'
  | 'extra-large'
  | 'huge';
export type SpinnerLabelPosition = 'above' | 'below' | 'before' | 'after';

export interface SpinnerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  appearance?: 'primary' | 'inverted';
  size?: SpinnerSize;
  label?: string;
  labelPosition?: SpinnerLabelPosition;
  children?: ReactNode;
}

const useSpinnerStyles = makeStyles({
  root: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    lineHeight: '0',
    minWidth: 'min-content',
    verticalAlign: 'middle',
    fontFamily: tokens.fontFamilyBase,
  },
  label: {
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    color: tokens.colorNeutralForeground2,
  },
  invertedLabel: {
    color: tokens.colorNeutralForegroundInverted,
  },
  ring: {
    display: 'inline-block',
    boxSizing: 'border-box',
    flex: 'none',
    borderRadius: '50%',
    border: '2px solid transparent',
    borderTopColor: tokens.colorBrandBackground,
    borderRightColor: tokens.colorBrandBackground,
    borderBottomColor: 'rgba(79, 107, 255, 0.2)',
    borderLeftColor: 'rgba(79, 107, 255, 0.2)',
    animationName: {
      from: { transform: 'rotate(0deg)' },
      to: { transform: 'rotate(360deg)' },
    },
    animationDuration: '0.9s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'linear',
    '@media (prefers-reduced-motion: reduce)': {
      animationDuration: '2.4s',
    },
  },
  invertedRing: {
    borderTopColor: '#FFFFFF',
    borderRightColor: '#FFFFFF',
    borderBottomColor: 'rgba(255, 255, 255, 0.35)',
    borderLeftColor: 'rgba(255, 255, 255, 0.35)',
  },
  extraTiny: {
    width: '12px',
    height: '12px',
    borderTopWidth: '1.5px',
    borderRightWidth: '1.5px',
    borderBottomWidth: '1.5px',
    borderLeftWidth: '1.5px',
  },
  tiny: {
    width: '14px',
    height: '14px',
    borderTopWidth: '2px',
    borderRightWidth: '2px',
    borderBottomWidth: '2px',
    borderLeftWidth: '2px',
  },
  extraSmall: {
    width: '16px',
    height: '16px',
    borderTopWidth: '2px',
    borderRightWidth: '2px',
    borderBottomWidth: '2px',
    borderLeftWidth: '2px',
  },
  small: {
    width: '20px',
    height: '20px',
    borderTopWidth: '2px',
    borderRightWidth: '2px',
    borderBottomWidth: '2px',
    borderLeftWidth: '2px',
  },
  medium: {
    width: '28px',
    height: '28px',
    borderTopWidth: '3px',
    borderRightWidth: '3px',
    borderBottomWidth: '3px',
    borderLeftWidth: '3px',
  },
  large: {
    width: '36px',
    height: '36px',
    borderTopWidth: '3px',
    borderRightWidth: '3px',
    borderBottomWidth: '3px',
    borderLeftWidth: '3px',
  },
  extraLarge: {
    width: '44px',
    height: '44px',
    borderTopWidth: '4px',
    borderRightWidth: '4px',
    borderBottomWidth: '4px',
    borderLeftWidth: '4px',
  },
  huge: {
    width: '56px',
    height: '56px',
    borderTopWidth: '4px',
    borderRightWidth: '4px',
    borderBottomWidth: '4px',
    borderLeftWidth: '4px',
  },
  positionAfter: {},
  positionBefore: { flexDirection: 'row-reverse' },
  positionAbove: { flexDirection: 'column-reverse', gap: '6px' },
  positionBelow: { flexDirection: 'column', gap: '6px' },
});

type SpinnerStyles = ReturnType<typeof useSpinnerStyles>;

const spinnerSizeClass: Record<SpinnerSize, keyof SpinnerStyles> = {
  'extra-tiny': 'extraTiny',
  tiny: 'tiny',
  'extra-small': 'extraSmall',
  small: 'small',
  medium: 'medium',
  large: 'large',
  'extra-large': 'extraLarge',
  huge: 'huge',
};

const spinnerLabelPositionClass: Record<SpinnerLabelPosition, keyof SpinnerStyles> = {
  above: 'positionAbove',
  below: 'positionBelow',
  before: 'positionBefore',
  after: 'positionAfter',
};

export function Spinner({
  appearance = 'primary',
  size = 'medium',
  label,
  labelPosition = 'after',
  className,
  style,
  children,
  role = 'progressbar',
  'aria-label': ariaLabel,
  ...rest
}: SpinnerProps) {
  const styles = useSpinnerStyles();
  const inverted = appearance === 'inverted';
  const labelContent = label ?? (typeof children === 'string' ? children : undefined);
  const classes = mergeClasses(
    'ui-spinner',
    styles.root,
    styles[spinnerLabelPositionClass[labelPosition]],
    className,
  );
  const accessibleName = ariaLabel ?? labelContent;

  return (
    <div
      {...rest}
      role={role}
      aria-label={accessibleName}
      className={classes}
      style={style}
    >
      <span
        className={mergeClasses(
          styles.ring,
          styles[spinnerSizeClass[size]],
          inverted && styles.invertedRing,
        )}
        aria-hidden="true"
      />
      {label ? (
        <span className={mergeClasses(styles.label, inverted && styles.invertedLabel)}>{label}</span>
      ) : children ? (
        <span className={mergeClasses(styles.label, inverted && styles.invertedLabel)}>{children}</span>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Skeleton / SkeletonItem                                                    */
/* -------------------------------------------------------------------------- */

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  appearance?: 'opaque' | 'translucent' | 'tint';
  animation?: 'wave' | 'pulse' | 'none';
  shimmer?: boolean;
  children?: ReactNode;
}

export interface SkeletonItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Height of the placeholder. Numbers are treated as pixels. */
  size?: number | string;
  shape?: 'circle' | 'square' | 'rectangle';
  appearance?: 'opaque' | 'translucent' | 'tint';
  animation?: 'wave' | 'pulse' | 'none';
  children?: ReactNode;
}

const useSkeletonStyles = makeStyles({
  root: {
    display: 'block',
    width: '100%',
  },
  translucent: { opacity: '0.7' },
  tint: { opacity: '0.9' },
  animationNone: {
    '& .ui-skeleton-item': {
      animationName: 'none',
    },
  },
  item: {
    display: 'block',
    boxSizing: 'border-box',
    width: '100%',
    height: '12px',
    borderRadius: '8px',
    backgroundColor: '#DCE2EE',
    backgroundImage: 'linear-gradient(90deg, #DCE2EE 0%, #EFF2F9 45%, #DCE2EE 90%)',
    backgroundSize: '200% 100%',
    backgroundRepeat: 'no-repeat',
    animationName: {
      from: { backgroundPosition: '200% 0' },
      to: { backgroundPosition: '-200% 0' },
    },
    animationDuration: '1.4s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-in-out',
    '@media (prefers-reduced-motion: reduce)': {
      animationName: 'none',
    },
  },
  itemTranslucent: { opacity: '0.7' },
  itemTint: {
    backgroundImage: 'linear-gradient(90deg, #D3DAE8 0%, #E4E9F3 45%, #D3DAE8 90%)',
  },
  shapeCircle: { borderRadius: '50%' },
  shapeSquare: { borderRadius: '4px' },
  shapeRectangle: { borderRadius: '8px' },
  wave: {},
  pulse: {
    animationName: {
      '0%': { opacity: '0.55' },
      '50%': { opacity: '0.95' },
      '100%': { opacity: '0.55' },
    },
    animationDuration: '1.4s',
    animationTimingFunction: 'ease-in-out',
  },
  none: { animationName: 'none' },
});

type SkeletonStyles = ReturnType<typeof useSkeletonStyles>;

const skeletonAnimationClass: Record<'wave' | 'pulse' | 'none', keyof SkeletonStyles> = {
  wave: 'wave',
  pulse: 'pulse',
  none: 'none',
};

const skeletonShapeClass: Record<'circle' | 'square' | 'rectangle', keyof SkeletonStyles> = {
  circle: 'shapeCircle',
  square: 'shapeSquare',
  rectangle: 'shapeRectangle',
};

export function Skeleton({
  appearance = 'opaque',
  animation = 'wave',
  shimmer = true,
  className,
  style,
  children,
  ...rest
}: SkeletonProps) {
  const styles = useSkeletonStyles();
  const resolvedAnimation = shimmer === false ? 'none' : animation;
  const classes = mergeClasses(
    'ui-skeleton',
    styles.root,
    appearance === 'translucent' && styles.translucent,
    appearance === 'tint' && styles.tint,
    resolvedAnimation === 'none' && styles.animationNone,
    className,
  );
  return (
    <div aria-hidden="true" {...rest} className={classes} style={style}>
      {children}
    </div>
  );
}

export function SkeletonItem({
  size = 12,
  shape = 'rectangle',
  appearance = 'opaque',
  animation = 'wave',
  className,
  style,
  children,
  ...rest
}: SkeletonItemProps) {
  const styles = useSkeletonStyles();
  const height = typeof size === 'number' ? `${size}px` : size;
  const circleWidth: CSSProperties =
    shape === 'circle' && style?.width === undefined ? { width: height } : {};
  const classes = mergeClasses(
    'ui-skeleton-item',
    styles.item,
    styles[skeletonShapeClass[shape]],
    appearance === 'translucent' && styles.itemTranslucent,
    appearance === 'tint' && styles.itemTint,
    styles[skeletonAnimationClass[animation]],
    className,
  );
  return (
    <div
      aria-hidden="true"
      {...rest}
      className={classes}
      style={{ height, ...circleWidth, ...style }}
    >
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ProgressBar                                                                */
/* -------------------------------------------------------------------------- */

export type ProgressBarColor = 'brand' | 'success' | 'warning' | 'error';

export interface ProgressBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'children'> {
  value?: number;
  max?: number;
  thickness?: 'medium' | 'large';
  color?: ProgressBarColor;
  shape?: 'rounded' | 'square';
  indeterminate?: boolean;
  children?: ReactNode;
}

const useProgressBarStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    width: '100%',
    minWidth: '0',
  },
  track: {
    position: 'relative',
    display: 'block',
    boxSizing: 'border-box',
    width: '100%',
    height: '6px',
    borderRadius: '999px',
    backgroundColor: '#D9DFEC',
    boxShadow: 'inset 1px 1px 3px rgba(163, 177, 198, 0.55)',
    overflow: 'hidden',
  },
  large: { height: '10px' },
  square: { borderRadius: '2px' },
  bar: {
    display: 'block',
    height: '100%',
    borderRadius: 'inherit',
    backgroundColor: tokens.colorBrandBackground,
    transitionProperty: 'width',
    transitionDuration: '200ms',
    transitionTimingFunction: 'ease',
    '@media (prefers-reduced-motion: reduce)': {
      transitionDuration: '0.01ms',
    },
  },
  success: { backgroundColor: '#107C10' },
  warning: { backgroundColor: '#EAA300' },
  error: { backgroundColor: '#D13438' },
  indeterminateBar: {
    width: '40%',
    minWidth: '24px',
    animationName: {
      from: { transform: 'translateX(-110%)' },
      to: { transform: 'translateX(360%)' },
    },
    animationDuration: '1.3s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-in-out',
    '@media (prefers-reduced-motion: reduce)': {
      animationDuration: '2.8s',
    },
  },
  label: {
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground3,
  },
});

type ProgressBarStyles = ReturnType<typeof useProgressBarStyles>;

const progressBarColorClass: Record<ProgressBarColor, keyof ProgressBarStyles | undefined> = {
  brand: undefined,
  success: 'success',
  warning: 'warning',
  error: 'error',
};

export function ProgressBar({
  value,
  max = 1,
  thickness = 'medium',
  color = 'brand',
  shape = 'rounded',
  indeterminate,
  className,
  style,
  children,
  role = 'progressbar',
  'aria-label': ariaLabel,
  ...rest
}: ProgressBarProps) {
  const styles = useProgressBarStyles();
  const isIndeterminate = indeterminate ?? value === undefined;
  const safeMax = max > 0 ? max : 1;
  const clamped = isIndeterminate ? 0 : Math.min(Math.max(value ?? 0, 0), safeMax);
  const percent = (clamped / safeMax) * 100;
  const colorClass = progressBarColorClass[color];
  const trackClasses = mergeClasses(
    styles.track,
    thickness === 'large' && styles.large,
    shape === 'square' && styles.square,
  );
  const barClasses = mergeClasses(
    styles.bar,
    colorClass ? styles[colorClass] : undefined,
    isIndeterminate && styles.indeterminateBar,
  );
  const classes = mergeClasses('ui-progressbar', styles.root, className);

  return (
    <div
      {...rest}
      role={role}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={isIndeterminate ? undefined : clamped}
      className={classes}
      style={style}
    >
      <div className={trackClasses}>
        <div
          className={barClasses}
          style={isIndeterminate ? undefined : { width: `${percent}%` }}
        />
      </div>
      {children ? <div className={styles.label}>{children}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MessageBar                                                                 */
/* -------------------------------------------------------------------------- */

export type MessageBarIntent = 'info' | 'warning' | 'error' | 'success';
export type MessageBarLayout = 'auto' | 'singleline' | 'multiline';

export interface MessageBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color'> {
  intent?: MessageBarIntent;
  layout?: MessageBarLayout;
  icon?: ReactNode;
  shape?: 'rounded' | 'square';
  children?: ReactNode;
}

export interface MessageBarActionsProps extends HTMLAttributes<HTMLDivElement> {
  containerAction?: ReactNode;
  children?: ReactNode;
}

export interface MessageBarBodyProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

export interface MessageBarTitleProps extends HTMLAttributes<HTMLSpanElement> {
  children?: ReactNode;
}

interface MessageBarPalette {
  background: string;
  border: string;
  accent: string;
  shadow: string;
}

const MESSAGE_BAR_PALETTE: Record<MessageBarIntent, MessageBarPalette> = {
  info: {
    background: '#EDF1FF',
    border: '#C2CDFF',
    accent: tokens.colorBrandBackground,
    shadow:
      '4px 4px 10px rgba(79, 107, 255, 0.12), -4px -4px 10px rgba(255, 255, 255, 0.72)',
  },
  warning: {
    background: tokens.colorStatusWarningBackground1,
    border: tokens.colorStatusWarningBorder1,
    accent: tokens.colorStatusWarningForeground3,
    shadow:
      '4px 4px 10px rgba(188, 75, 9, 0.12), -4px -4px 10px rgba(255, 255, 255, 0.72)',
  },
  error: {
    background: tokens.colorStatusDangerBackground1,
    border: tokens.colorStatusDangerBorder1,
    accent: tokens.colorStatusDangerForeground1,
    shadow:
      '4px 4px 10px rgba(177, 14, 28, 0.12), -4px -4px 10px rgba(255, 255, 255, 0.72)',
  },
  success: {
    background: tokens.colorStatusSuccessBackground1,
    border: tokens.colorStatusSuccessBorder1,
    accent: tokens.colorStatusSuccessForeground1,
    shadow:
      '4px 4px 10px rgba(16, 124, 16, 0.12), -4px -4px 10px rgba(255, 255, 255, 0.72)',
  },
};

const MESSAGE_BAR_ICONS: Record<MessageBarIntent, ReactNode> = {
  info: <Info size={20} strokeWidth={1.8} />,
  warning: <TriangleAlert size={20} strokeWidth={1.8} />,
  error: <CircleX size={20} strokeWidth={1.8} />,
  success: <CircleCheck size={20} strokeWidth={1.8} />,
};

const useMessageBarStyles = makeStyles({
  messageBar: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    boxSizing: 'border-box',
    width: '100%',
    minHeight: '38px',
    padding: '9px 12px',
    borderTopWidth: '1px',
    borderRightWidth: '1px',
    borderBottomWidth: '1px',
    borderLeftWidth: '3px',
    borderTopStyle: 'solid',
    borderRightStyle: 'solid',
    borderBottomStyle: 'solid',
    borderLeftStyle: 'solid',
    borderRadius: '12px',
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
  },
  messageBarMultiline: {
    padding: '12px 14px',
  },
  messageBarSquare: {
    borderRadius: '5px',
  },
  messageBarIcon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
    fontSize: '20px',
    lineHeight: '1',
    width: '1em',
    height: '1em',
    '& svg': {
      width: '1em',
      height: '1em',
      display: 'block',
    },
  },
  messageBarContent: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
    flex: '1 1 auto',
    minWidth: '0',
  },
  messageBarBody: {
    flex: '1 1 auto',
    minWidth: '0',
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightRegular,
    lineHeight: tokens.lineHeightBase300,
    color: tokens.colorNeutralForeground1,
    overflowWrap: 'anywhere',
  },
  messageBarTitle: {
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: tokens.lineHeightBase300,
    color: 'inherit',
    // Fluent puts a trailing space after the title so following body text
    // starts on the same line, like "Title body…", and wraps naturally.
    '&::after': {
      content: '" "',
    },
  },
  messageBarActions: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '4px',
    flex: 'none',
    marginLeft: 'auto',
    alignSelf: 'flex-start',
  },
});

export function MessageBar({
  intent = 'info',
  layout = 'singleline',
  icon,
  shape = 'rounded',
  className,
  style,
  children,
  role = 'group',
  'aria-live': ariaLive,
  ...rest
}: MessageBarProps) {
  const styles = useMessageBarStyles();
  const palette = MESSAGE_BAR_PALETTE[intent] ?? MESSAGE_BAR_PALETTE.info;
  // Fluent always shows an intent icon; an explicit `icon` replaces it, and
  // `icon={null}` hides it entirely.
  const iconNode = icon === undefined ? MESSAGE_BAR_ICONS[intent] : icon;
  const classes = mergeClasses(
    'ui-messagebar',
    styles.messageBar,
    layout === 'multiline' && styles.messageBarMultiline,
    shape === 'square' && styles.messageBarSquare,
    className,
  );
  const rootStyle: CSSProperties = {
    backgroundColor: palette.background,
    borderColor: palette.border,
    borderLeftColor: palette.accent,
    boxShadow: palette.shadow,
    ...style,
  };

  return (
    <div
      {...rest}
      role={role}
      aria-live={ariaLive ?? (intent === 'info' ? 'polite' : 'assertive')}
      className={classes}
      style={rootStyle}
    >
      {iconNode ? (
        <span className={styles.messageBarIcon} aria-hidden="true" style={{ color: palette.accent }}>
          {iconNode}
        </span>
      ) : null}
      <div className={styles.messageBarContent}>{children}</div>
    </div>
  );
}

export function MessageBarBody({ className, style, children, ...rest }: MessageBarBodyProps) {
  const styles = useMessageBarStyles();
  return (
    <div
      {...rest}
      className={mergeClasses('ui-messagebar-body', styles.messageBarBody, className)}
      style={style}
    >
      {children}
    </div>
  );
}

export function MessageBarTitle({ className, style, children, ...rest }: MessageBarTitleProps) {
  const styles = useMessageBarStyles();
  return (
    <span
      {...rest}
      className={mergeClasses('ui-messagebar-title', styles.messageBarTitle, className)}
      style={style}
    >
      {children}
    </span>
  );
}

export function MessageBarActions({
  containerAction,
  className,
  style,
  children,
  ...rest
}: MessageBarActionsProps) {
  const styles = useMessageBarStyles();
  return (
    <div
      {...rest}
      className={mergeClasses('ui-messagebar-actions', styles.messageBarActions, className)}
      style={style}
    >
      {children}
      {containerAction}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Tooltip                                                                    */
/* -------------------------------------------------------------------------- */

export type TooltipRelationship = 'label' | 'description' | 'inaccessible';

export interface TooltipProps {
  /** Tooltip text (or node whose text is used as the accessible label). */
  content: ReactNode;
  /**
   * `label` names an icon-only trigger via `aria-label`; `description` only
   * adds the native `title` hint. `inaccessible` leaves the trigger untouched.
   */
  relationship?: TooltipRelationship;
  withArrow?: boolean;
  appearance?: 'normal' | 'inverted';
  positioning?: unknown;
  showDelay?: number;
  hideDelay?: number;
  visible?: boolean;
  mountNode?: unknown;
  onVisibleChange?: (...args: any[]) => void;
  children?: ReactNode;
}

/** Best-effort text extraction from tooltip content (string, number or JSX). */
function tooltipText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string') return node.trim();
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) {
    return node
      .map((child) => tooltipText(child))
      .filter((part) => part !== '')
      .join(' ');
  }
  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode; title?: string; 'aria-label'?: string };
    const text = tooltipText(props.children);
    if (text) return text;
    if (typeof props.title === 'string') return props.title.trim();
    if (typeof props['aria-label'] === 'string') return props['aria-label'].trim();
  }
  return '';
}

/**
 * Accessible tooltip without a wrapper element.
 *
 * A wrapper would break flex/grid layouts throughout the tools (many tooltips
 * sit directly inside toolbar rows or wrap `Badge`/icon nodes), so this clones
 * the single child instead and feeds the native `title` attribute for the
 * visual hint. Refs and the child's element type are preserved by
 * `cloneElement`; the child's existing `aria-label`/`title` are never
 * overwritten.
 */
export function Tooltip({ content, relationship = 'label', children }: TooltipProps) {
  const items = Children.toArray(children);
  if (items.length !== 1 || !isValidElement(items[0])) {
    return <>{children}</>;
  }
  // Keep the original element when possible so its key is untouched; when the
  // child arrived as a one-element array/fragment, fall back to the flattened
  // child instead of letting `Children.only` throw.
  const onlyChild = Children.only(isValidElement(children) ? children : items[0]);
  if (!isValidElement(onlyChild)) {
    return <>{children}</>;
  }
  if (relationship === 'inaccessible') {
    return onlyChild;
  }

  const child = onlyChild as ReactElement<Record<string, unknown>>;
  const text = tooltipText(content);
  if (!text) return child;

  const existing = child.props;
  const nextProps: Record<string, unknown> = {};
  if (relationship === 'label') {
    if (!existing['aria-label'] && !existing['aria-labelledby']) {
      nextProps['aria-label'] = text;
    }
    if (existing.title === undefined) {
      nextProps.title = text;
    }
  } else if (relationship === 'description') {
    if (existing.title === undefined) {
      nextProps.title = text;
    }
  }

  if (Object.keys(nextProps).length === 0) return child;
  return cloneElement(child, nextProps as Partial<Record<string, unknown>>);
}
