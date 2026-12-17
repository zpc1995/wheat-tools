/**
 * Local form controls: drop-in replacements for the Fluent UI v9 form
 * components the tools used to import.
 *
 * The public API deliberately mirrors the Fluent call sites the tools were
 * written against so that only the import path has to change:
 *
 *   - `onChange` is the two-argument Fluent shape: `(event, data)` where
 *     `data.value` carries the new value for Input/Textarea/Select/RadioGroup/
 *     Slider and `data.checked` carries the boolean for Checkbox/Switch.
 *   - Native attributes (`type`, `min`, `max`, `step`, `placeholder`, `list`,
 *     `disabled`, `aria-*`, `onKeyDown`, `style`, `ref`, …) are forwarded to
 *     the actual control.
 *   - `style` lands on the outermost element (callers use it for width/flex).
 *     `className` on `Input` is applied to the native `<input>` so the existing
 *     `wt-inline-input` utility keeps applying to the field itself; layout
 *     classes that callers historically put on Fluent's root (ListFilter's
 *     `flex`/`min-width`) are also applied to the shell so flex rows keep
 *     their layout.
 *
 * Visually the controls follow the soft-plastic language from
 * `styles/global.css`: cool grey grounds with `--wt-inset-shadow`, brand blue
 * `#4F6BFF`, 10–16px radii, and a clearly visible focus ring on every keyboard
 * focusable control (the a11y audit measures focus styles with real Tab
 * presses).
 *
 * Stable class names kept for tests and browser scripts: `ui-input`,
 * `ui-textarea`, `ui-select`, `ui-field`, `ui-checkbox`, `ui-switch`,
 * `ui-radio-group`, `ui-radio`, `ui-slider`.
 */
import {
  Children,
  Fragment,
  createContext,
  forwardRef,
  isValidElement,
  useContext,
  useId,
  useState,
  type ChangeEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { makeStyles, mergeClasses, tokens } from './styling';

/* -------------------------------------------------------------------------- */
/* Shared soft-plastic values                                                 */
/* -------------------------------------------------------------------------- */

const FOCUS_OUTLINE = `2px solid ${tokens.colorBrandStroke1}`;
const INSET_SHADOW = 'var(--wt-inset-shadow)';
const INSET_SHADOW_STRONG = 'var(--wt-inset-shadow-strong)';
const SURFACE_BG = 'var(--wt-bg)';
const CODE_FONT =
  "'Cascadia Code', 'Cascadia Mono', Consolas, 'SF Mono', Menlo, monospace";

const CHECK_ICON =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='none' stroke='%23ffffff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' d='M3.2 8.4l3.1 3.1 6.5-6.9'/%3E%3C/svg%3E")`;
const SELECT_ARROW =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath fill='none' stroke='%235A6175' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' d='M1 1.5l5 5 5-5'/%3E%3C/svg%3E")`;

/** True for anything React would actually render (so `0` is kept, `''` is not). */
function hasContent(node: ReactNode): boolean {
  return node !== null && node !== undefined && node !== false && node !== '';
}

/* -------------------------------------------------------------------------- */
/* Styles                                                                     */
/* -------------------------------------------------------------------------- */

const useStyles = makeStyles({
  /* ---- Input ------------------------------------------------------------- */
  inputRoot: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    width: '100%',
    minWidth: 0,
    minHeight: '38px',
    padding: '0 12px',
    border: 0,
    borderRadius: '12px',
    backgroundColor: SURFACE_BG,
    boxShadow: INSET_SHADOW,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    boxSizing: 'border-box',
    transitionProperty: 'box-shadow',
    transitionDuration: '150ms',
    ':focus-within': {
      boxShadow: INSET_SHADOW_STRONG,
    },
  },
  inputRootSmall: {
    minHeight: '32px',
    padding: '0 10px',
    borderRadius: '10px',
  },
  inputRootLarge: {
    minHeight: '44px',
    padding: '0 14px',
    borderRadius: '14px',
  },
  inputSlot: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    color: tokens.colorNeutralForeground3,
  },
  inputFieldBase: {
    flex: '1 1 auto',
    minWidth: 0,
    width: '100%',
    margin: 0,
    padding: '8px 0',
    border: 0,
    borderRadius: '8px',
    backgroundColor: 'transparent',
    color: 'inherit',
    lineHeight: tokens.lineHeightBase300,
    outline: 'none',
    '::placeholder': {
      color: tokens.colorNeutralForeground4,
      opacity: 1,
    },
    '::-webkit-search-decoration': {
      display: 'none',
    },
    '::-webkit-search-cancel-button': {
      display: 'none',
    },
    ':focus-visible': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
      boxShadow: 'none',
    },
    ':focus': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
      boxShadow: 'none',
    },
    ':disabled': {
      color: tokens.colorNeutralForegroundDisabled,
      cursor: 'not-allowed',
      WebkitTextFillColor: tokens.colorNeutralForegroundDisabled,
    },
  },
  inputFieldFont: {
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
  },

  /* ---- Textarea ---------------------------------------------------------- */
  textarea: {
    display: 'block',
    width: '100%',
    minHeight: '120px',
    padding: '12px 14px',
    border: 0,
    borderRadius: '12px',
    backgroundColor: SURFACE_BG,
    boxShadow: INSET_SHADOW,
    color: tokens.colorNeutralForeground1,
    fontFamily: CODE_FONT,
    fontSize: '13px',
    lineHeight: 1.6,
    resize: 'vertical',
    boxSizing: 'border-box',
    outline: 'none',
    transitionProperty: 'box-shadow',
    transitionDuration: '150ms',
    '::placeholder': {
      color: tokens.colorNeutralForeground4,
      opacity: 1,
    },
    ':focus-visible': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
      boxShadow: INSET_SHADOW_STRONG,
    },
    ':focus': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
      boxShadow: INSET_SHADOW_STRONG,
    },
    ':disabled': {
      color: tokens.colorNeutralForegroundDisabled,
      cursor: 'not-allowed',
      opacity: 0.7,
    },
  },

  /* ---- Select ------------------------------------------------------------ */
  select: {
    minWidth: 0,
    minHeight: '38px',
    padding: '7px 34px 7px 12px',
    border: 0,
    borderRadius: '12px',
    backgroundColor: SURFACE_BG,
    backgroundImage: SELECT_ARROW,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 12px center',
    backgroundSize: '12px 8px',
    boxShadow: INSET_SHADOW,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    appearance: 'none',
    WebkitAppearance: 'none',
    MozAppearance: 'none',
    boxSizing: 'border-box',
    cursor: 'pointer',
    outline: 'none',
    transitionProperty: 'box-shadow',
    transitionDuration: '150ms',
    ':focus-visible': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
      boxShadow: INSET_SHADOW_STRONG,
    },
    ':focus': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
      boxShadow: INSET_SHADOW_STRONG,
    },
    ':disabled': {
      color: tokens.colorNeutralForegroundDisabled,
      cursor: 'not-allowed',
      opacity: 0.65,
    },
  },

  /* ---- Field ------------------------------------------------------------- */
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: 0,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
  },
  fieldHorizontal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: '10px',
  },
  fieldDisplay: {
    gap: '2px',
    padding: '8px 10px',
    border: `1px solid ${tokens.colorNeutralStroke3}`,
    borderRadius: tokens.borderRadiusMedium,
    minWidth: 0,
  },
  fieldLabel: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    flexShrink: 0,
    color: tokens.colorNeutralForeground2,
    fontSize: '12.5px',
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: '18px',
  },
  fieldLabelSmall: {
    fontSize: '12px',
    lineHeight: '16px',
  },
  fieldLabelLarge: {
    fontSize: '14px',
    lineHeight: '20px',
  },
  fieldRequired: {
    color: tokens.colorPaletteRedForeground1,
  },
  fieldBody: {
    display: 'flex',
    flex: '1 1 auto',
    flexDirection: 'column',
    gap: '4px',
    minWidth: 0,
  },
  fieldValue: {
    color: tokens.colorNeutralForeground1,
    fontSize: '13.5px',
    lineHeight: '20px',
    overflowWrap: 'anywhere',
  },
  fieldHint: {
    color: tokens.colorNeutralForeground3,
    fontSize: '12px',
    lineHeight: '16px',
  },
  fieldValidation: {
    color: tokens.colorNeutralForeground3,
    fontSize: '12px',
    lineHeight: '16px',
  },
  fieldValidationError: {
    color: tokens.colorPaletteRedForeground1,
  },
  fieldValidationWarning: {
    color: tokens.colorPaletteYellowForeground1,
  },
  fieldValidationSuccess: {
    color: tokens.colorPaletteGreenForeground1,
  },

  /* ---- Shared disabled label applier ------------------------------------- */
  controlDisabled: {
    cursor: 'not-allowed',
    color: tokens.colorNeutralForegroundDisabled,
  },

  /* ---- Checkbox ---------------------------------------------------------- */
  checkboxRoot: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    minWidth: 0,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    cursor: 'pointer',
    userSelect: 'none',
    verticalAlign: 'middle',
  },
  checkboxInput: {
    appearance: 'none',
    WebkitAppearance: 'none',
    flexShrink: 0,
    width: '18px',
    height: '18px',
    margin: 0,
    padding: 0,
    border: 0,
    borderRadius: '6px',
    backgroundColor: SURFACE_BG,
    backgroundImage: 'none',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    backgroundSize: '14px 14px',
    boxShadow: INSET_SHADOW_STRONG,
    color: tokens.colorNeutralForeground1,
    cursor: 'pointer',
    outline: 'none',
    transitionProperty: 'background-color, box-shadow',
    transitionDuration: '150ms',
    ':checked': {
      backgroundColor: tokens.colorBrandBackground,
      backgroundImage: CHECK_ICON,
      boxShadow:
        'inset 1px 1px 2px rgba(46, 65, 199, 0.35), 0 0 0 1px rgba(79, 107, 255, 0.18)',
    },
    ':focus-visible': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
    },
    ':focus': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
    },
    ':disabled': {
      cursor: 'not-allowed',
      opacity: 0.55,
    },
  },
  checkboxLabel: {
    minWidth: 0,
    color: 'inherit',
    cursor: 'inherit',
  },

  /* ---- Switch ------------------------------------------------------------ */
  switchRoot: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '10px',
    minWidth: 0,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    cursor: 'pointer',
    userSelect: 'none',
    verticalAlign: 'middle',
  },
  switchControl: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    borderRadius: '999px',
    ':focus-within': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '3px',
    },
  },
  switchInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    margin: 0,
    padding: 0,
    opacity: 0,
    cursor: 'pointer',
    zIndex: 1,
    ':checked + .ui-switch__track': {
      backgroundColor: tokens.colorBrandBackground,
      boxShadow: 'inset 1px 1px 3px rgba(46, 65, 199, 0.45)',
    },
    ':checked + .ui-switch__track .ui-switch__thumb': {
      transform: 'translateX(18px)',
      backgroundColor: '#FFFFFF',
    },
    ':disabled + .ui-switch__track': {
      opacity: 0.6,
    },
    ':disabled': {
      cursor: 'not-allowed',
    },
  },
  switchTrack: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    width: '40px',
    height: '22px',
    borderRadius: '999px',
    backgroundColor: SURFACE_BG,
    boxShadow: INSET_SHADOW_STRONG,
    transitionProperty: 'background-color, box-shadow',
    transitionDuration: '160ms',
  },
  switchThumb: {
    position: 'absolute',
    top: '2px',
    left: '2px',
    width: '18px',
    height: '18px',
    borderRadius: '50%',
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow:
      '1px 1px 3px rgba(163, 177, 198, 0.55), -1px -1px 3px rgba(255, 255, 255, 0.9)',
    transitionProperty: 'transform, background-color',
    transitionDuration: '160ms',
  },
  switchLabel: {
    minWidth: 0,
    color: 'inherit',
    cursor: 'inherit',
  },

  /* ---- Radio group / radio ----------------------------------------------- */
  radioGroup: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '8px',
    minWidth: 0,
    fontFamily: tokens.fontFamilyBase,
  },
  radioGroupHorizontal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: '16px',
    rowGap: '8px',
  },
  radioRoot: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    minWidth: 0,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    cursor: 'pointer',
    userSelect: 'none',
    verticalAlign: 'middle',
  },
  radioInput: {
    appearance: 'none',
    WebkitAppearance: 'none',
    flexShrink: 0,
    width: '18px',
    height: '18px',
    margin: 0,
    padding: 0,
    border: 0,
    borderRadius: '50%',
    backgroundColor: SURFACE_BG,
    backgroundImage: 'none',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    boxShadow: INSET_SHADOW_STRONG,
    cursor: 'pointer',
    outline: 'none',
    transitionProperty: 'background-color, box-shadow, background-image',
    transitionDuration: '150ms',
    ':checked': {
      backgroundColor: '#FFFFFF',
      backgroundImage: `radial-gradient(circle, ${tokens.colorBrandBackground} 0 3.2px, transparent 4px)`,
      boxShadow: `inset 0 0 0 2px ${tokens.colorBrandBackground}`,
    },
    ':focus-visible': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
    },
    ':focus': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
    },
    ':disabled': {
      cursor: 'not-allowed',
      opacity: 0.55,
    },
  },
  radioLabel: {
    minWidth: 0,
    color: 'inherit',
    cursor: 'inherit',
  },

  /* ---- Slider ------------------------------------------------------------ */
  slider: {
    display: 'block',
    width: '100%',
    height: '24px',
    margin: 0,
    padding: 0,
    backgroundColor: 'transparent',
    appearance: 'none',
    WebkitAppearance: 'none',
    boxSizing: 'border-box',
    cursor: 'pointer',
    outline: 'none',
    ':focus-visible': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
      borderRadius: '999px',
    },
    ':focus': {
      outline: FOCUS_OUTLINE,
      outlineOffset: '2px',
      borderRadius: '999px',
    },
    '::-webkit-slider-runnable-track': {
      height: '8px',
      borderRadius: '999px',
      backgroundColor: SURFACE_BG,
      boxShadow: INSET_SHADOW_STRONG,
    },
    '::-webkit-slider-thumb': {
      appearance: 'none',
      WebkitAppearance: 'none',
      width: '20px',
      height: '20px',
      marginTop: '-6px',
      borderRadius: '50%',
      border: '3px solid #F4F6FB',
      backgroundColor: tokens.colorBrandBackground,
      boxShadow: '0 2px 5px rgba(79, 107, 255, 0.4)',
      cursor: 'pointer',
    },
    '::-moz-range-track': {
      height: '8px',
      borderRadius: '999px',
      backgroundColor: SURFACE_BG,
      boxShadow: INSET_SHADOW_STRONG,
    },
    '::-moz-range-progress': {
      height: '8px',
      borderRadius: '999px',
      backgroundColor: tokens.colorBrandBackground,
    },
    '::-moz-range-thumb': {
      width: '20px',
      height: '20px',
      borderRadius: '50%',
      border: '3px solid #F4F6FB',
      backgroundColor: tokens.colorBrandBackground,
      boxShadow: '0 2px 5px rgba(79, 107, 255, 0.4)',
      cursor: 'pointer',
    },
    ':disabled': {
      cursor: 'not-allowed',
      opacity: 0.55,
    },
  },
});

/* -------------------------------------------------------------------------- */
/* Input                                                                      */
/* -------------------------------------------------------------------------- */

export interface InputOnChangeData {
  /** New value of the input, taken from `event.target.value`. */
  value: string;
}

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size'> {
  /**
   * Fluent-compatible change handler: `(event, data)` where `data.value` is the
   * new string. Callers that only need the native event can keep using the
   * first argument, since it is the real React change event.
   */
  onChange?: (event: ChangeEvent<HTMLInputElement>, data: InputOnChangeData) => void;
  /** Leading adornment rendered inside the inset field (e.g. a search icon). */
  contentBefore?: ReactNode;
  /** Trailing adornment rendered inside the inset field (e.g. a clear button). */
  contentAfter?: ReactNode;
  /** Fluent size scale; controls the root height/radius. */
  size?: 'small' | 'medium' | 'large';
}

/**
 * Text input with an inset neumorphic shell. `style` is applied to the shell
 * (`<span class="ui-input">`) so width/flex callers size the whole control;
 * `className` and a `ref` go to the native `<input>` so `wt-inline-input` and
 * `focus()` calls keep working.
 *
 * The legacy `wt-inline-input` utility also carries the shell's old box
 * styling, so that particular class is kept off the shell. Any other
 * `className` is additionally mirrored onto the shell: Fluent's Input placed
 * it on the root, and `ListFilter` still passes its `flex` sizing there.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { onChange, className, style, contentBefore, contentAfter, size, disabled, ...rest },
  ref,
) {
  const styles = useStyles();
  const mono = typeof className === 'string' && className.includes('wt-inline-input');

  return (
    <span
      className={mergeClasses(
        'ui-input',
        styles.inputRoot,
        size === 'small' && styles.inputRootSmall,
        size === 'large' && styles.inputRootLarge,
        disabled && styles.controlDisabled,
        !mono && className,
      )}
      style={style}
    >
      {hasContent(contentBefore) && (
        <span className={mergeClasses('ui-input__before', styles.inputSlot)}>{contentBefore}</span>
      )}
      <input
        ref={ref}
        {...rest}
        disabled={disabled}
        className={mergeClasses(
          'ui-input__field',
          className,
          styles.inputFieldBase,
          !mono && styles.inputFieldFont,
        )}
        onChange={(event) => {
          onChange?.(event, { value: event.target.value });
        }}
      />
      {hasContent(contentAfter) && (
        <span className={mergeClasses('ui-input__after', styles.inputSlot)}>{contentAfter}</span>
      )}
    </span>
  );
});

/* -------------------------------------------------------------------------- */
/* Textarea                                                                   */
/* -------------------------------------------------------------------------- */

export interface TextareaOnChangeData {
  /** New value of the textarea, taken from `event.target.value`. */
  value: string;
}

export interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  onChange?: (event: ChangeEvent<HTMLTextAreaElement>, data: TextareaOnChangeData) => void;
}

/** Multi-line text input. Renders a native `<textarea>`; `className` (for
 * example `wt-code-area`) and `style` apply to that element. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { onChange, className, style, ...rest },
  ref,
) {
  const styles = useStyles();

  return (
    <textarea
      ref={ref}
      {...rest}
      className={mergeClasses('ui-textarea', styles.textarea, className)}
      style={style}
      onChange={(event) => {
        onChange?.(event, { value: event.target.value });
      }}
    />
  );
});

/* -------------------------------------------------------------------------- */
/* Select                                                                     */
/* -------------------------------------------------------------------------- */

export interface SelectOnChangeData {
  /** New value of the select, taken from `event.target.value`. */
  value: string;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  onChange?: (event: ChangeEvent<HTMLSelectElement>, data: SelectOnChangeData) => void;
}

/**
 * Renders native `<option>` children as-is. As a migration courtesy it also
 * flattens Fluent-style `<Option value text>` elements (and fragments) into
 * native options, so a call site that still imports Fluent's `Option` keeps
 * working until it is moved over to plain `<option>`.
 */
function toNativeOptions(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    if (child.type === Fragment) {
      const fragmentProps = child.props as { children?: ReactNode };
      return toNativeOptions(fragmentProps.children);
    }
    if (typeof child.type === 'string') return child;
    const optionProps = child.props as {
      value?: unknown;
      text?: ReactNode;
      children?: ReactNode;
      disabled?: boolean;
    };
    if (optionProps && 'value' in optionProps) {
      return (
        <option key={child.key} value={String(optionProps.value ?? '')} disabled={optionProps.disabled}>
          {optionProps.children ?? optionProps.text}
        </option>
      );
    }
    return child;
  });
}

/** Native `<select>` with the same inset styling as `Input`. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { onChange, className, style, children, ...rest },
  ref,
) {
  const styles = useStyles();

  return (
    <select
      ref={ref}
      {...rest}
      className={mergeClasses('ui-select', styles.select, className)}
      style={style}
      onChange={(event) => {
        onChange?.(event, { value: event.target.value });
      }}
    >
      {toNativeOptions(children)}
    </select>
  );
});

/* -------------------------------------------------------------------------- */
/* Field                                                                      */
/* -------------------------------------------------------------------------- */

export type FieldOrientation = 'vertical' | 'horizontal';
export type FieldValidationState = 'error' | 'warning' | 'success' | 'none';
export type FieldSize = 'small' | 'medium' | 'large';

export interface FieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Label rendered above (or beside, when horizontal) the control. */
  label?: ReactNode;
  /** Helper text shown below the control. */
  hint?: ReactNode;
  /** Validation message shown below the control. */
  validationMessage?: ReactNode;
  /** Defaults to `error` when `validationMessage` is set, otherwise `none`. */
  validationState?: FieldValidationState;
  /** `vertical` (default) puts the label above the control. */
  orientation?: FieldOrientation;
  /**
   * Read-only display value. When no `children` are supplied, the field renders
   * `label` + `value` as a small info cell instead of a form row.
   */
  value?: ReactNode;
  /** Appends an asterisk to the label and styles the label as required. */
  required?: boolean;
  /** Controls the label size. */
  size?: FieldSize;
  /** Associates the `<label>` with a control id when one is available. */
  htmlFor?: string;
  children?: ReactNode;
}

/**
 * Label + control + hint/validation wrapper. Used in two modes:
 *
 *   - form row: `<Field label="宽度"><Input … /></Field>`
 *   - read-only cell: `<Field label="浏览器" value="Chrome 120" />`
 */
export function Field({
  label,
  hint,
  validationMessage,
  validationState,
  orientation = 'vertical',
  value,
  required,
  size = 'medium',
  className,
  style,
  children,
  htmlFor,
  ...rest
}: FieldProps) {
  const styles = useStyles();
  const isDisplay = !hasContent(children) && value !== undefined && value !== null;
  const resolvedValidation =
    validationState ?? (hasContent(validationMessage) ? 'error' : 'none');

  return (
    <div
      {...rest}
      className={mergeClasses(
        'ui-field',
        styles.field,
        orientation === 'horizontal' && styles.fieldHorizontal,
        isDisplay && styles.fieldDisplay,
        className,
      )}
      style={style}
    >
      {hasContent(label) && (
        <label
          className={mergeClasses(
            'ui-field__label',
            styles.fieldLabel,
            size === 'small' && styles.fieldLabelSmall,
            size === 'large' && styles.fieldLabelLarge,
          )}
          htmlFor={htmlFor}
        >
          {label}
          {required && (
            <span className={styles.fieldRequired} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className={mergeClasses('ui-field__body', styles.fieldBody)}>
        {isDisplay ? (
          <span className={mergeClasses('ui-field__value', styles.fieldValue)}>{value}</span>
        ) : (
          children
        )}
        {hasContent(validationMessage) && (
          <div
            className={mergeClasses(
              'ui-field__validation',
              styles.fieldValidation,
              resolvedValidation === 'error' && styles.fieldValidationError,
              resolvedValidation === 'warning' && styles.fieldValidationWarning,
              resolvedValidation === 'success' && styles.fieldValidationSuccess,
            )}
            role={
              resolvedValidation === 'error' || resolvedValidation === 'warning'
                ? 'alert'
                : undefined
            }
          >
            {validationMessage}
          </div>
        )}
        {hasContent(hint) && (
          <div className={mergeClasses('ui-field__hint', styles.fieldHint)}>{hint}</div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Checkbox                                                                   */
/* -------------------------------------------------------------------------- */

export interface CheckboxOnChangeData {
  /** New checked state, taken from `event.target.checked`. */
  checked: boolean;
}

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'type' | 'checked' | 'size'> {
  checked?: boolean;
  onChange?: (event: ChangeEvent<HTMLInputElement>, data: CheckboxOnChangeData) => void;
  /** Visible label text; the input is wrapped in a `<label>`. */
  label?: ReactNode;
  children?: ReactNode;
}

/**
 * Native checkbox with a custom inset indicator. `className`/`style` go on the
 * wrapping `<label>` (matching Fluent, which kept them on the root), while
 * `aria-label`, `id`, `name`, `disabled`, etc. go on the input itself.
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { checked, onChange, label, children, className, style, disabled, ...rest },
  ref,
) {
  const styles = useStyles();
  const content = children ?? label;

  return (
    <label
      className={mergeClasses(
        'ui-checkbox',
        styles.checkboxRoot,
        disabled && styles.controlDisabled,
        className,
      )}
      style={style}
    >
      <input
        ref={ref}
        {...rest}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        className={mergeClasses('ui-checkbox__input', styles.checkboxInput)}
        onChange={(event) => {
          onChange?.(event, { checked: event.target.checked });
        }}
      />
      {hasContent(content) && (
        <span className={mergeClasses('ui-checkbox__label', styles.checkboxLabel)}>{content}</span>
      )}
    </label>
  );
});

/* -------------------------------------------------------------------------- */
/* Switch                                                                     */
/* -------------------------------------------------------------------------- */

export interface SwitchOnChangeData {
  /** New checked state, taken from `event.target.checked`. */
  checked: boolean;
}

export interface SwitchProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'onChange' | 'type' | 'role' | 'checked' | 'size'
  > {
  checked?: boolean;
  onChange?: (event: ChangeEvent<HTMLInputElement>, data: SwitchOnChangeData) => void;
  /** Visible label text; clicking it toggles the switch. */
  label?: ReactNode;
  children?: ReactNode;
}

/**
 * Toggle switch built on a real `<input type="checkbox" role="switch">` so it
 * is keyboard focusable and named by its label. The input is transparent and
 * covers the track; the visible focus ring is drawn on the track wrapper via
 * `:focus-within`, which is the parent the a11y audit inspects.
 */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { checked, onChange, label, children, className, style, disabled, ...rest },
  ref,
) {
  const styles = useStyles();
  const content = children ?? label;

  return (
    <label
      className={mergeClasses(
        'ui-switch',
        styles.switchRoot,
        disabled && styles.controlDisabled,
        className,
      )}
      style={style}
    >
      <span className={mergeClasses('ui-switch__control', styles.switchControl)}>
        <input
          ref={ref}
          {...rest}
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          className={mergeClasses('ui-switch__input', styles.switchInput)}
          onChange={(event) => {
            onChange?.(event, { checked: event.target.checked });
          }}
        />
        <span className={mergeClasses('ui-switch__track', styles.switchTrack)} aria-hidden="true">
          <span className={mergeClasses('ui-switch__thumb', styles.switchThumb)} />
        </span>
      </span>
      {hasContent(content) && (
        <span className={mergeClasses('ui-switch__label', styles.switchLabel)}>{content}</span>
      )}
    </label>
  );
});

/* -------------------------------------------------------------------------- */
/* RadioGroup + Radio                                                         */
/* -------------------------------------------------------------------------- */

export interface RadioGroupOnChangeData {
  /** Value of the newly selected radio item. */
  value: string;
}

interface RadioGroupContextValue {
  name: string;
  value: string | undefined;
  onChange: (event: ChangeEvent<HTMLInputElement>, data: RadioGroupOnChangeData) => void;
  disabled?: boolean;
  required?: boolean;
}

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export interface RadioGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Currently selected radio value. */
  value?: string;
  /** Initial value when used uncontrolled. */
  defaultValue?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>, data: RadioGroupOnChangeData) => void;
  /** `vertical` (default) stacks options; `horizontal` lays them in a row. */
  layout?: 'vertical' | 'horizontal';
  /** Shared `name` for the radios; generated from `useId` when omitted. */
  name?: string;
  disabled?: boolean;
  required?: boolean;
  children?: ReactNode;
}

/**
 * Groups radios under a `role="radiogroup"` and shares the selected value,
 * name and change handler through context. Native radio arrow-key navigation
 * therefore keeps working out of the box.
 */
export function RadioGroup({
  value,
  defaultValue,
  onChange,
  layout = 'vertical',
  name,
  disabled,
  required,
  className,
  style,
  children,
  ...rest
}: RadioGroupProps) {
  const styles = useStyles();
  const generatedName = useId();
  const [internalValue, setInternalValue] = useState<string | undefined>(defaultValue);
  const currentValue = value !== undefined ? value : internalValue;
  const groupName = name ?? generatedName;

  const handleChange = (
    event: ChangeEvent<HTMLInputElement>,
    data: RadioGroupOnChangeData,
  ) => {
    if (value === undefined) setInternalValue(data.value);
    onChange?.(event, data);
  };

  return (
    <div
      role="radiogroup"
      {...rest}
      className={mergeClasses(
        'ui-radio-group',
        styles.radioGroup,
        layout === 'horizontal' && styles.radioGroupHorizontal,
        className,
      )}
      style={style}
    >
      <RadioGroupContext.Provider
        value={{ name: groupName, value: currentValue, onChange: handleChange, disabled, required }}
      >
        {children}
      </RadioGroupContext.Provider>
    </div>
  );
}

export interface RadioProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'onChange' | 'type' | 'checked' | 'defaultChecked' | 'size' | 'value'
  > {
  /** Value reported to the parent `RadioGroup` when this option is selected. */
  value: string;
  /** Visible label text; the input is wrapped in a `<label>`. */
  label?: ReactNode;
  children?: ReactNode;
}

/** Native radio input with a custom inset indicator, driven by `RadioGroup`. */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { value, label, children, className, style, disabled, required, name, ...rest },
  ref,
) {
  const styles = useStyles();
  const group = useContext(RadioGroupContext);
  const content = children ?? label;
  const isDisabled = disabled ?? group?.disabled;
  const isRequired = required ?? group?.required;
  const resolvedName = name ?? group?.name;

  return (
    <label
      className={mergeClasses(
        'ui-radio',
        styles.radioRoot,
        isDisabled && styles.controlDisabled,
        className,
      )}
      style={style}
    >
      <input
        ref={ref}
        {...rest}
        type="radio"
        name={resolvedName}
        value={value}
        checked={group ? group.value === value : undefined}
        disabled={isDisabled}
        required={isRequired}
        className={mergeClasses('ui-radio__input', styles.radioInput)}
        onChange={(event) => {
          group?.onChange(event, { value });
        }}
      />
      {hasContent(content) && (
        <span className={mergeClasses('ui-radio__label', styles.radioLabel)}>{content}</span>
      )}
    </label>
  );
});

/* -------------------------------------------------------------------------- */
/* Slider                                                                     */
/* -------------------------------------------------------------------------- */

export interface SliderOnChangeData {
  /** New numeric value, parsed from the range input. */
  value: number;
}

export interface SliderProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'onChange' | 'type' | 'size' | 'value' | 'defaultValue' | 'min' | 'max' | 'step'
  > {
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  onChange?: (event: ChangeEvent<HTMLInputElement>, data: SliderOnChangeData) => void;
}

/**
 * Native range input styled as a recessed track with a raised brand thumb.
 *
 * A few existing call sites (image quality, password length/word count) pass no
 * `aria-label`; a fallback name keeps the slider announced instead of failing
 * the a11y audit's accessible-name check. Passing `aria-label` or
 * `aria-labelledby` overrides it.
 */
export const Slider = forwardRef<HTMLInputElement, SliderProps>(function Slider(
  {
    value,
    defaultValue,
    min,
    max,
    step,
    onChange,
    className,
    style,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...rest
  },
  ref,
) {
  const styles = useStyles();
  const resolvedAriaLabel = ariaLabel || (ariaLabelledBy ? undefined : '滑块');

  return (
    <input
      ref={ref}
      {...rest}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      defaultValue={defaultValue}
      aria-label={resolvedAriaLabel}
      aria-labelledby={ariaLabelledBy}
      className={mergeClasses('ui-slider', styles.slider, className)}
      style={style}
      onChange={(event) => {
        onChange?.(event, { value: Number(event.target.value) });
      }}
    />
  );
});
