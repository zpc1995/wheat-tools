/**
 * Local overlay primitives: Dropdown, Tabs, Toast/Toaster and `useId`.
 *
 * These replace the matching @fluentui/react-components exports without
 * changing call sites. The components are deliberately small:
 *
 * - `Dropdown` is a controlled combobox (button + listbox). Options are read
 *   from the JSX children (including `OptionGroup` and arrays/fragments), so
 *   callers keep writing `<Option value=... text=...>label</Option>`.
 *   The popup is `position: fixed` and positioned from the trigger's bounding
 *   box, so it escapes `overflow: hidden` surfaces and the scrolling content
 *   pane without needing a portal (and stays inside the component's DOM for
 *   tests that query the listbox relative to the control).
 * - `TabList` + `Tab` implement a roving-tabindex tablist. ArrowLeft/Right
 *   (plus Up/Down for vertical lists), Home and End move focus and select.
 * - Toast state lives in a module-level store keyed by `toasterId`, so a
 *   `dispatchToast` that happens before the matching `Toaster` mounts is not
 *   lost and the controller functions stay referentially stable (many tools
 *   put `dispatchToast` in a `useCallback` dependency list).
 * - `useId` wraps React's `useId`, stripping the colons so its result can be
 *   used safely in DOM ids and `htmlFor`.
 *
 * Styling follows the app's soft-plastic (neumorphic) language: cool grey
 * ground, soft raised/inset shadows, 10–12px radii and the brand blue
 * (#4F6BFF) as the accent. Stable class names (`ui-dropdown`, `ui-option`,
 * `ui-tabs`, `ui-tab`, `ui-toast`, `ui-toaster`) are kept for checks.
 */
import {
  Children,
  Fragment,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId as useReactId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEventHandler,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEventHandler,
  type ReactNode,
} from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { makeStyles, mergeClasses, tokens } from './styling';

/* -------------------------------------------------------------------------- */
/* Stable id helper                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Unique, stable DOM id without colons.
 *
 * React's `useId` returns values such as `:r3:` which are awkward in `id`
 * attributes (and invalid in unescaped CSS selectors). Stripping the
 * punctuation keeps the React-derived uniqueness while producing ids that are
 * safe for `htmlFor`, `aria-controls` and `getElementById`.
 */
export function useId(prefix = 'ui'): string {
  const reactId = useReactId();
  const safePrefix = prefix.replace(/[^A-Za-z0-9_-]/g, '') || 'ui';
  const safeId = reactId.replace(/[^A-Za-z0-9_-]/g, '');
  return `${safePrefix}-${safeId}`;
}

/* -------------------------------------------------------------------------- */
/* Shared style sheet                                                         */
/* -------------------------------------------------------------------------- */

const useStyles = makeStyles({
  /* ------------------------------- Dropdown ------------------------------- */
  dropdownRoot: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'stretch',
    verticalAlign: 'middle',
    maxWidth: '100%',
  },
  dropdown: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    width: '100%',
    minWidth: 0,
    minHeight: '34px',
    padding: '6px 10px 6px 12px',
    border: 0,
    borderRadius: '10px',
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    boxShadow:
      '4px 4px 10px rgba(163, 177, 198, 0.42), -4px -4px 10px rgba(255, 255, 255, 0.86)',
    fontFamily: 'inherit',
    fontSize: '14px',
    lineHeight: '20px',
    fontWeight: 500,
    textAlign: 'left',
    cursor: 'pointer',
    transitionProperty: 'box-shadow, background-color, color',
    transitionDuration: '120ms',
    transitionTimingFunction: 'cubic-bezier(0.33, 0, 0.67, 1)',
    ':hover': {
      backgroundColor: '#F3F5FA',
      color: tokens.colorBrandForeground1,
    },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorBrandStroke1}`,
      outlineOffset: '2px',
    },
    ':disabled': {
      cursor: 'not-allowed',
      color: tokens.colorNeutralForegroundDisabled,
      backgroundColor: tokens.colorNeutralBackgroundDisabled,
      boxShadow: 'none',
    },
  },
  dropdownOpen: {
    boxShadow:
      'inset 3px 3px 7px rgba(163, 177, 198, 0.5), inset -3px -3px 7px rgba(255, 255, 255, 0.9)',
    color: tokens.colorBrandForeground1,
  },
  dropdownValue: {
    flex: '1 1 auto',
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  dropdownPlaceholder: {
    color: tokens.colorNeutralForeground3,
    fontWeight: 400,
  },
  dropdownChevron: {
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'inherit',
    opacity: 0.72,
    transitionProperty: 'transform',
    transitionDuration: '120ms',
  },
  dropdownChevronOpen: {
    transform: 'rotate(180deg)',
  },
  dropdownPopup: {
    position: 'fixed',
    zIndex: 10000,
    display: 'flex',
    flexDirection: 'column',
    width: 'max-content',
    padding: '6px',
    overflowY: 'auto',
    border: '1px solid rgba(197, 204, 221, 0.55)',
    borderRadius: '12px',
    backgroundColor: '#F1F3F9',
    color: tokens.colorNeutralForeground1,
    boxShadow:
      '10px 10px 24px rgba(163, 177, 198, 0.45), -8px -8px 20px rgba(255, 255, 255, 0.9)',
    fontFamily: 'inherit',
    fontSize: '14px',
    lineHeight: '20px',
  },
  option: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '7px 10px',
    borderRadius: '8px',
    color: tokens.colorNeutralForeground1,
    fontSize: '14px',
    lineHeight: '20px',
    cursor: 'pointer',
    userSelect: 'none',
    ':hover': {
      backgroundColor: 'rgba(79, 107, 255, 0.1)',
    },
  },
  optionActive: {
    backgroundColor: 'rgba(79, 107, 255, 0.12)',
  },
  optionSelected: {
    color: tokens.colorBrandForeground1,
    fontWeight: 600,
  },
  optionDisabled: {
    color: tokens.colorNeutralForegroundDisabled,
    cursor: 'not-allowed',
    ':hover': {
      backgroundColor: 'transparent',
    },
  },
  optionText: {
    flex: '1 1 auto',
    minWidth: 0,
    overflowWrap: 'anywhere',
  },
  optionCheck: {
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: tokens.colorBrandForeground1,
  },
  optionGroup: {
    display: 'flex',
    flexDirection: 'column',
  },
  optionGroupLabel: {
    padding: '6px 10px 2px',
    color: tokens.colorNeutralForeground3,
    fontSize: '12px',
    lineHeight: '16px',
    fontWeight: 600,
    letterSpacing: '0.02em',
  },
  optionGroupLabelSpaced: {
    marginTop: '4px',
    paddingTop: '8px',
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
  },

  /* --------------------------------- Tabs --------------------------------- */
  tabs: {
    display: 'inline-flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '4px',
    maxWidth: '100%',
    minWidth: 0,
    padding: '4px',
    borderRadius: '12px',
    backgroundColor: tokens.colorNeutralBackground2,
    boxShadow:
      'inset 3px 3px 7px rgba(163, 177, 198, 0.48), inset -3px -3px 7px rgba(255, 255, 255, 0.9)',
  },
  tabsSmall: {
    gap: '2px',
    padding: '3px',
    borderRadius: '10px',
  },
  tabsLarge: {
    gap: '6px',
    padding: '5px',
  },
  tabsVertical: {
    flexDirection: 'column',
    alignItems: 'stretch',
    width: 'fit-content',
  },
  tab: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '6px 14px',
    border: 0,
    borderRadius: '9px',
    backgroundColor: 'transparent',
    color: tokens.colorNeutralForeground2,
    fontFamily: 'inherit',
    fontSize: '14px',
    lineHeight: '20px',
    fontWeight: 500,
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    transitionProperty: 'background-color, color, box-shadow',
    transitionDuration: '120ms',
    ':hover': {
      color: tokens.colorBrandForeground1,
      backgroundColor: 'rgba(255, 255, 255, 0.45)',
    },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorBrandStroke1}`,
      outlineOffset: '2px',
    },
    ':disabled': {
      cursor: 'not-allowed',
      color: tokens.colorNeutralForegroundDisabled,
    },
  },
  tabSmall: {
    gap: '4px',
    padding: '3px 10px',
    borderRadius: '8px',
    fontSize: '12px',
    lineHeight: '18px',
  },
  tabLarge: {
    gap: '8px',
    padding: '8px 18px',
    fontSize: '16px',
    lineHeight: '22px',
  },
  tabSelected: {
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorBrandForeground1,
    fontWeight: 600,
    boxShadow:
      '4px 4px 9px rgba(163, 177, 198, 0.45), -4px -4px 9px rgba(255, 255, 255, 0.95)',
    ':hover': {
      backgroundColor: tokens.colorNeutralBackground1,
      color: tokens.colorBrandForeground1,
    },
  },
  tabVertical: {
    justifyContent: 'flex-start',
    width: '100%',
  },
  tabIcon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
  },
  tabLabel: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    minWidth: 0,
  },

  /* -------------------------------- Toaster ------------------------------- */
  toaster: {
    position: 'fixed',
    zIndex: 10000,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxWidth: 'calc(100vw - 32px)',
    pointerEvents: 'none',
  },
  toasterTopEnd: {
    top: '72px',
    right: '16px',
    alignItems: 'flex-end',
  },
  toasterTopStart: {
    top: '72px',
    left: '16px',
    alignItems: 'flex-start',
  },
  toasterTop: {
    top: '72px',
    left: '50%',
    transform: 'translateX(-50%)',
    alignItems: 'center',
  },
  toasterBottomEnd: {
    bottom: '16px',
    right: '16px',
    alignItems: 'flex-end',
  },
  toasterBottomStart: {
    bottom: '16px',
    left: '16px',
    alignItems: 'flex-start',
  },
  toasterBottom: {
    bottom: '16px',
    left: '50%',
    transform: 'translateX(-50%)',
    alignItems: 'center',
  },
  toastItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    pointerEvents: 'auto',
  },
  toast: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    maxWidth: 'min(420px, calc(100vw - 32px))',
    padding: '10px 12px 10px 14px',
    border: '1px solid rgba(255, 255, 255, 0.75)',
    borderRadius: '12px',
    backgroundColor: '#F1F3F9',
    color: tokens.colorNeutralForeground1,
    boxShadow:
      '8px 8px 18px rgba(163, 177, 198, 0.45), -6px -6px 16px rgba(255, 255, 255, 0.9)',
    fontFamily: 'inherit',
    fontSize: '14px',
    lineHeight: '20px',
    pointerEvents: 'auto',
  },
  toastInfo: {
    borderLeft: `4px solid ${tokens.colorBrandStroke1}`,
  },
  toastSuccess: {
    borderLeft: `4px solid ${tokens.colorStatusSuccessBorderActive}`,
  },
  toastError: {
    borderLeft: `4px solid ${tokens.colorStatusDangerBorderActive}`,
  },
  toastWarning: {
    borderLeft: `4px solid ${tokens.colorStatusWarningBorderActive}`,
  },
  toastContent: {
    flex: '1 1 auto',
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  toastTitle: {
    color: 'inherit',
    fontSize: '14px',
    lineHeight: '20px',
    fontWeight: 500,
    overflowWrap: 'anywhere',
  },
  toastClose: {
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '22px',
    height: '22px',
    marginTop: '1px',
    padding: 0,
    border: 0,
    borderRadius: '6px',
    backgroundColor: 'transparent',
    color: tokens.colorNeutralForeground3,
    cursor: 'pointer',
    ':hover': {
      backgroundColor: 'rgba(163, 177, 198, 0.28)',
      color: tokens.colorNeutralForeground1,
    },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorBrandStroke1}`,
      outlineOffset: '2px',
    },
  },
});

type OverlayStyles = ReturnType<typeof useStyles>;

/* -------------------------------------------------------------------------- */
/* Dropdown                                                                   */
/* -------------------------------------------------------------------------- */

export type DropdownSelectEvent =
  | ReactMouseEvent<HTMLElement>
  | ReactKeyboardEvent<HTMLElement>;

export interface OptionOnSelectData {
  optionValue: string | undefined;
  optionText: string | undefined;
  selectedOptions: string[];
}

export interface DropdownProps {
  /** Text shown in the trigger; controlled by the owner. */
  value?: string;
  /** Initial display/selection value for an uncontrolled dropdown. */
  defaultValue?: string;
  /** Selected option values; drives the selected highlight/check mark. */
  selectedOptions?: string[];
  defaultSelectedOptions?: string[];
  onOptionSelect?: (event: DropdownSelectEvent, data: OptionOnSelectData) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  style?: CSSProperties;
  /** Native hint; also added by a wrapping tooltip with relationship="description". */
  title?: string;
  children?: ReactNode;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** Accepted so a wrapping tooltip can attach its pointer/focus listeners. */
  onPointerEnter?: PointerEventHandler<HTMLElement>;
  onPointerLeave?: PointerEventHandler<HTMLElement>;
  onFocus?: FocusEventHandler<HTMLElement>;
  onBlur?: FocusEventHandler<HTMLElement>;
}

export interface OptionProps {
  value: string;
  text?: string;
  disabled?: boolean;
  children?: ReactNode;
}

export interface OptionGroupProps {
  label?: ReactNode;
  children?: ReactNode;
}

/**
 * Marker component. Dropdown reads its props from the JSX tree; the fallback
 * markup below only matters if an Option is rendered outside a Dropdown.
 */
export function Option({ value, text, disabled, children }: OptionProps) {
  return (
    <div
      className="ui-option"
      role="option"
      aria-selected={false}
      aria-disabled={disabled || undefined}
      data-value={value}
    >
      {children ?? text}
    </div>
  );
}

/** Marker component for grouping Options inside a Dropdown. */
export function OptionGroup({ label, children }: OptionGroupProps) {
  return (
    <div
      className="ui-option-group"
      role="group"
      aria-label={typeof label === 'string' ? label : undefined}
    >
      {label !== undefined && label !== null && (
        <div className="ui-option-group__label">{label}</div>
      )}
      {children}
    </div>
  );
}

interface GroupInfo {
  key: string;
  label: ReactNode;
}

interface DropdownOptionMeta {
  value: string;
  text: string;
  content: ReactNode;
  disabled: boolean;
  groupKey?: string;
  groupLabel?: ReactNode;
  index: number;
}

interface DropdownGroupSegment {
  key: string;
  groupKey?: string;
  groupLabel?: ReactNode;
  options: DropdownOptionMeta[];
}

interface DropdownPosition {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  minWidth: number;
  maxWidth: number;
  maxHeight: number;
}

function flattenText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flattenText).join('');
  if (isValidElement(node)) {
    return flattenText((node.props as { children?: ReactNode }).children);
  }
  return '';
}

/** Plain-text form of an option label, matching the browser's whitespace rules. */
function optionTextOf(node: ReactNode): string {
  return flattenText(node).replace(/\s+/g, ' ').trim();
}

function pushOption(
  props: OptionProps,
  out: DropdownOptionMeta[],
  group?: GroupInfo,
): void {
  const hasChildren =
    props.children !== undefined && props.children !== null && props.children !== false;
  const text = props.text !== undefined ? props.text : optionTextOf(props.children);
  out.push({
    value: props.value,
    text,
    content: hasChildren ? props.children : props.text,
    disabled: Boolean(props.disabled),
    groupKey: group?.key,
    groupLabel: group?.label,
    index: out.length,
  });
}

function collectDropdownOptions(
  children: ReactNode,
  out: DropdownOptionMeta[],
  group?: GroupInfo,
): void {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === Option) {
      pushOption(child.props as OptionProps, out, group);
      return;
    }
    if (child.type === OptionGroup) {
      const props = child.props as OptionGroupProps;
      const keyBase =
        child.key !== null && child.key !== undefined ? String(child.key) : String(out.length);
      collectDropdownOptions(props.children, out, {
        key: `group-${keyBase}-${out.length}`,
        label: props.label,
      });
      return;
    }
    if (child.type === Fragment) {
      collectDropdownOptions(
        (child.props as { children?: ReactNode }).children,
        out,
        group,
      );
    }
  });
}

function groupDropdownOptions(options: DropdownOptionMeta[]): DropdownGroupSegment[] {
  const segments: DropdownGroupSegment[] = [];
  for (const option of options) {
    const last = segments[segments.length - 1];
    if (last !== undefined && last.groupKey === option.groupKey) {
      last.options.push(option);
    } else {
      segments.push({
        key: option.groupKey ?? `plain-${option.index}`,
        groupKey: option.groupKey,
        groupLabel: option.groupLabel,
        options: [option],
      });
    }
  }
  return segments;
}

function assignRef<T>(
  ref: ((instance: T | null) => void) | { current: T | null } | null | undefined,
  value: T | null,
): void {
  if (typeof ref === 'function') {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}

/**
 * Controlled dropdown. The trigger is a `role="combobox"` button carrying
 * `aria-label` (so tests can find it with `button[aria-label=...]`); opening it
 * renders a `role="listbox"` with `role="option"` children.
 */
export const Dropdown = forwardRef<HTMLDivElement, DropdownProps>(function Dropdown(
  props,
  forwardedRef,
) {
  const {
    value,
    defaultValue,
    selectedOptions,
    defaultSelectedOptions,
    onOptionSelect,
    placeholder,
    disabled = false,
    id,
    className,
    style,
    title,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    ...rest
  } = props;

  const styles = useStyles();
  const generatedId = useId('ui-dropdown');
  const buttonId = id ?? generatedId;
  const listboxId = `${buttonId}-listbox`;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<DropdownPosition | null>(null);
  const [uncontrolledSelected, setUncontrolledSelected] = useState<
    string | undefined
  >(() => defaultSelectedOptions?.[0]);

  const rootRef = useRef<HTMLDivElement | null>(null);

  const options: DropdownOptionMeta[] = [];
  collectDropdownOptions(children, options);

  const selectedValues =
    selectedOptions ?? (uncontrolledSelected !== undefined ? [uncontrolledSelected] : []);

  const isSelectedValue = (option: DropdownOptionMeta): boolean => {
    if (selectedValues.length > 0) return selectedValues.includes(option.value);
    if (value !== undefined && value !== '') {
      return value === option.value || value === option.text;
    }
    return false;
  };

  const updatePosition = useCallback(() => {
    const element = rootRef.current;
    if (!element || typeof window === 'undefined') return;
    const rect = element.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const availableHeight = openUp ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(96, Math.min(360, availableHeight));
    const maxWidthLimit = Math.max(120, Math.min(420, viewportWidth - margin * 2));
    const rightAligned =
      rect.left + maxWidthLimit > viewportWidth - margin &&
      rect.right > viewportWidth / 2;

    let left: number | undefined;
    let right: number | undefined;
    let maxWidth: number;
    if (rightAligned) {
      right = Math.max(margin, viewportWidth - rect.right);
      maxWidth = Math.max(120, Math.min(maxWidthLimit, rect.right - margin));
    } else {
      left = Math.max(
        margin,
        Math.min(rect.left, viewportWidth - margin - maxWidthLimit),
      );
      maxWidth = Math.max(120, Math.min(maxWidthLimit, viewportWidth - margin - left));
    }
    const minWidth = Math.min(Math.max(rect.width, 120), maxWidth);

    setPosition({
      ...(openUp
        ? { bottom: viewportHeight - rect.top + gap }
        : { top: rect.bottom + gap }),
      ...(right !== undefined ? { right } : { left }),
      minWidth,
      maxWidth,
      maxHeight,
    });
  }, []);

  // Clicking outside closes; scrolling/resizing re-anchors the fixed popup.
  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && rootRef.current?.contains(target)) return;
      setOpen(false);
    };
    // `mousedown` closes before a click lands on the control underneath;
    // `click` keeps programmatic `.click()` (which fires no mousedown) behaving
    // the same as a real pointer press.
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('click', handleOutside, true);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('click', handleOutside, true);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  // Disabling a dropdown while it is open should not leave a live popup.
  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  const handleRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      assignRef(forwardedRef, node);
    },
    [forwardedRef],
  );

  const enabled = (option: DropdownOptionMeta): boolean => !option.disabled;

  const firstEnabledIndex = (): number => options.findIndex(enabled);

  const lastEnabledIndex = (): number => {
    for (let index = options.length - 1; index >= 0; index -= 1) {
      if (!options[index].disabled) return index;
    }
    return -1;
  };

  const findSelectedIndex = (): number =>
    options.findIndex((option) => !option.disabled && isSelectedValue(option));

  const openMenu = (initialIndex: number): void => {
    if (initialIndex >= 0) setActiveIndex(initialIndex);
    updatePosition();
    setOpen(true);
  };

  const chooseOption = (option: DropdownOptionMeta, event: DropdownSelectEvent): void => {
    if (option.disabled) return;
    if (selectedOptions === undefined) setUncontrolledSelected(option.value);
    onOptionSelect?.(event, {
      optionValue: option.value,
      optionText: option.text,
      selectedOptions: [option.value],
    });
    setOpen(false);
  };

  const moveActive = (step: 1 | -1): void => {
    if (options.length === 0) return;
    let index = activeIndex;
    if (index < 0 || index >= options.length) index = step > 0 ? -1 : options.length;
    for (let next = index + step; next >= 0 && next < options.length; next += step) {
      if (!options[next].disabled) {
        setActiveIndex(next);
        return;
      }
    }
  };

  const handleTriggerClick = (): void => {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    const selected = findSelectedIndex();
    openMenu(selected >= 0 ? selected : firstEnabledIndex());
  };

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (disabled) return;
    const { key } = event;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        const selected = findSelectedIndex();
        if (selected >= 0) openMenu(selected);
        else openMenu(key === 'ArrowDown' ? firstEnabledIndex() : lastEnabledIndex());
      } else {
        moveActive(key === 'ArrowDown' ? 1 : -1);
      }
      return;
    }
    if (open && (key === 'Home' || key === 'End')) {
      event.preventDefault();
      const target = key === 'Home' ? firstEnabledIndex() : lastEnabledIndex();
      if (target >= 0) setActiveIndex(target);
      return;
    }
    if (key === 'Enter' || key === ' ') {
      if (open) {
        event.preventDefault();
        const active = options[activeIndex];
        if (active && !active.disabled) chooseOption(active, event);
        else setOpen(false);
      }
      // When closed, the button's native activation (click) opens the listbox.
      return;
    }
    if (key === 'Escape') {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
      return;
    }
    if (key === 'Tab' && open) {
      // Let focus move on; the popup must not linger behind it.
      setOpen(false);
    }
  };

  const expanded = open && position !== null;
  const selectedOption =
    selectedValues.length > 0
      ? options.find((option) => option.value === selectedValues[0])
      : undefined;
  const displayValue = value ?? selectedOption?.text ?? defaultValue ?? '';
  const shownText = displayValue !== '' ? displayValue : placeholder ?? '';
  const hasValue = displayValue !== '';
  const listboxLabel = ariaLabel !== undefined ? `${ariaLabel}选项列表` : '选项列表';

  const renderOption = (option: DropdownOptionMeta) => {
    const selected = isSelectedValue(option);
    const active = option.index === activeIndex;
    return (
      <div
        key={`option-${option.index}`}
        id={`${listboxId}-option-${option.index}`}
        role="option"
        aria-selected={selected}
        aria-disabled={option.disabled || undefined}
        data-value={option.value}
        className={mergeClasses(
          styles.option,
          active && styles.optionActive,
          selected && styles.optionSelected,
          option.disabled && styles.optionDisabled,
          'ui-option',
          selected && 'ui-option--selected',
        )}
        onMouseDown={(event) => event.preventDefault()}
        onMouseEnter={() => {
          if (!option.disabled) setActiveIndex(option.index);
        }}
        onClick={(event) => {
          if (option.disabled) return;
          chooseOption(option, event);
        }}
      >
        <span className={styles.optionText}>{option.content}</span>
        {selected && (
          <span className={styles.optionCheck} aria-hidden="true">
            <Check size={14} />
          </span>
        )}
      </div>
    );
  };

  const popupStyle: CSSProperties | undefined =
    position !== null
      ? {
          top: position.top,
          bottom: position.bottom,
          left: position.left,
          right: position.right,
          minWidth: position.minWidth,
          maxWidth: position.maxWidth,
          maxHeight: position.maxHeight,
        }
      : undefined;
  const segments = groupDropdownOptions(options);

  return (
    <div
      {...rest}
      ref={handleRootRef}
      className={mergeClasses(styles.dropdownRoot, className)}
      style={style}
    >
      <button
        type="button"
        id={buttonId}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={expanded}
        aria-controls={expanded ? listboxId : undefined}
        aria-activedescendant={
          expanded && activeIndex >= 0 && activeIndex < options.length
            ? `${listboxId}-option-${activeIndex}`
            : undefined
        }
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        title={title}
        disabled={disabled}
        className={mergeClasses(
          styles.dropdown,
          expanded && styles.dropdownOpen,
          'ui-dropdown',
          expanded && 'ui-dropdown--open',
        )}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
      >
        <span
          className={mergeClasses(
            styles.dropdownValue,
            !hasValue && styles.dropdownPlaceholder,
          )}
        >
          {shownText}
        </span>
        <span
          className={mergeClasses(
            styles.dropdownChevron,
            expanded && styles.dropdownChevronOpen,
          )}
          aria-hidden="true"
        >
          <ChevronDown size={16} />
        </span>
      </button>

      {expanded && popupStyle !== undefined && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={listboxLabel}
          className={mergeClasses(styles.dropdownPopup, 'ui-dropdown__listbox')}
          style={popupStyle}
        >
          {segments.map((segment, segmentIndex) => {
            const optionNodes = segment.options.map((option) => renderOption(option));
            if (segment.groupKey !== undefined) {
              return (
                <div
                  key={segment.key}
                  role="group"
                  aria-label={
                    typeof segment.groupLabel === 'string'
                      ? segment.groupLabel
                      : undefined
                  }
                  className={styles.optionGroup}
                >
                  <div
                    className={mergeClasses(
                      styles.optionGroupLabel,
                      segmentIndex > 0 && styles.optionGroupLabelSpaced,
                    )}
                    aria-hidden="true"
                  >
                    {segment.groupLabel}
                  </div>
                  {optionNodes}
                </div>
              );
            }
            return <Fragment key={segment.key}>{optionNodes}</Fragment>;
          })}
        </div>
      )}
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* TabList + Tab                                                              */
/* -------------------------------------------------------------------------- */

export type TabValue = string | number;

export interface SelectTabData {
  value: TabValue;
}

export type SelectTabEvent =
  | ReactMouseEvent<HTMLElement>
  | ReactKeyboardEvent<HTMLElement>
  | React.FocusEvent<HTMLElement>;

export interface TabListProps {
  selectedValue?: TabValue | null;
  defaultSelectedValue?: TabValue;
  onTabSelect?: (event: SelectTabEvent, data: SelectTabData) => void;
  size?: 'small' | 'medium' | 'large';
  vertical?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  children?: ReactNode;
}

export interface TabProps {
  value: TabValue;
  icon?: ReactNode;
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

interface TabMeta {
  value: TabValue;
  icon?: ReactNode;
  disabled: boolean;
  content: ReactNode;
  key: string;
}

/**
 * Marker component. TabList lifts each Tab's props into its own button markup;
 * the fallback below only renders if a Tab is used outside a TabList.
 */
export function Tab({ value, icon, disabled, children, className, style }: TabProps) {
  const styles = useStyles();
  return (
    <button
      type="button"
      role="tab"
      aria-selected={false}
      data-value={String(value)}
      disabled={disabled}
      className={mergeClasses(styles.tab, 'ui-tab', className)}
      style={style}
    >
      {icon !== undefined && icon !== null && (
        <span className={styles.tabIcon} aria-hidden="true">
          {icon}
        </span>
      )}
      <span className={styles.tabLabel}>{children}</span>
    </button>
  );
}

function collectTabs(children: ReactNode, out: TabMeta[]): void {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === Tab) {
      const props = child.props as TabProps;
      out.push({
        value: props.value,
        icon: props.icon,
        disabled: Boolean(props.disabled),
        content: props.children,
        key: `${String(child.key ?? 'tab')}-${out.length}`,
      });
      return;
    }
    if (child.type === Fragment) {
      collectTabs((child.props as { children?: ReactNode }).children, out);
    }
  });
}

/**
 * Tab strip. Selection is controlled through `selectedValue`; the parent
 * updates it in `onTabSelect`. Clicking or using the Arrow keys calls
 * `onTabSelect(event, { value })`.
 */
export function TabList({
  selectedValue,
  defaultSelectedValue,
  onTabSelect,
  size = 'medium',
  vertical = false,
  disabled = false,
  className,
  style,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  children,
}: TabListProps) {
  const styles = useStyles();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [uncontrolledValue, setUncontrolledValue] = useState<TabValue | undefined>(
    defaultSelectedValue,
  );

  const current = selectedValue !== undefined ? selectedValue : uncontrolledValue;
  const tabs = useMemo(() => {
    const collected: TabMeta[] = [];
    collectTabs(children, collected);
    return collected;
  }, [children]);

  const selectedIndex = tabs.findIndex((tab) => !tab.disabled && tab.value === current);
  const tabbableIndex =
    selectedIndex >= 0 ? selectedIndex : tabs.findIndex((tab) => !tab.disabled);

  const focusTab = (index: number): void => {
    tabRefs.current[index]?.focus();
  };

  const selectTab = (index: number, event: SelectTabEvent): void => {
    const tab = tabs[index];
    if (tab === undefined || tab.disabled || disabled) return;
    if (selectedValue === undefined) setUncontrolledValue(tab.value);
    onTabSelect?.(event, { value: tab.value });
    if (event.type === 'keydown') focusTab(index);
  };

  const moveTo = (from: number, step: 1 | -1): number => {
    const count = tabs.length;
    if (count === 0) return -1;
    for (let offset = 1; offset <= count; offset += 1) {
      const candidate = (((from + step * offset) % count) + count) % count;
      if (!tabs[candidate].disabled) return candidate;
    }
    return -1;
  };

  const handleTabKeyDown = (
    index: number,
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ): void => {
    if (disabled) return;
    const { key } = event;
    let nextIndex = -1;
    if (key === 'ArrowRight') nextIndex = moveTo(index, 1);
    else if (key === 'ArrowLeft') nextIndex = moveTo(index, -1);
    else if (vertical && key === 'ArrowDown') nextIndex = moveTo(index, 1);
    else if (vertical && key === 'ArrowUp') nextIndex = moveTo(index, -1);
    else if (key === 'Home') nextIndex = tabs.findIndex((tab) => !tab.disabled);
    else if (key === 'End') {
      for (let candidate = tabs.length - 1; candidate >= 0; candidate -= 1) {
        if (!tabs[candidate].disabled) {
          nextIndex = candidate;
          break;
        }
      }
    }
    if (nextIndex < 0 || nextIndex === index) return;
    event.preventDefault();
    selectTab(nextIndex, event);
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      className={mergeClasses(
        styles.tabs,
        size === 'small' && styles.tabsSmall,
        size === 'large' && styles.tabsLarge,
        vertical && styles.tabsVertical,
        'ui-tabs',
        className,
      )}
      style={style}
    >
      {tabs.map((tab, index) => {
        const selected = index === selectedIndex;
        return (
          <button
            key={tab.key}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={index === tabbableIndex ? 0 : -1}
            disabled={disabled || tab.disabled}
            data-value={String(tab.value)}
            className={mergeClasses(
              styles.tab,
              size === 'small' && styles.tabSmall,
              size === 'large' && styles.tabLarge,
              selected && styles.tabSelected,
              vertical && styles.tabVertical,
              'ui-tab',
              selected && 'ui-tab--selected',
            )}
            onClick={(event) => selectTab(index, event)}
            onKeyDown={(event) => handleTabKeyDown(index, event)}
          >
            {tab.icon !== undefined && tab.icon !== null && (
              <span className={styles.tabIcon} aria-hidden="true">
                {tab.icon}
              </span>
            )}
            <span className={styles.tabLabel}>{tab.content}</span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Toast + Toaster                                                            */
/* -------------------------------------------------------------------------- */

export type ToastIntent = 'info' | 'success' | 'error' | 'warning';
export type ToastPoliteness = 'polite' | 'assertive';
export type ToastPosition =
  | 'top-end'
  | 'top-start'
  | 'top'
  | 'bottom-end'
  | 'bottom-start'
  | 'bottom';

export interface ToastOptions {
  timeout?: number;
  intent?: ToastIntent;
  politeness?: ToastPoliteness;
  toastId?: string;
  data?: unknown;
  pauseOnHover?: boolean;
  pauseOnWindowBlur?: boolean;
  priority?: number;
  onStatusChange?: (status: 'queued' | 'visible' | 'dismissed' | 'unmounted') => void;
}

export type ToastDispatchOptions = ToastOptions;

export interface ToastUpdateOptions {
  toastId: string;
  content?: ReactNode;
  intent?: ToastIntent;
  timeout?: number;
  politeness?: ToastPoliteness;
}

export interface ToastController {
  dispatchToast: (content: ReactNode, options?: ToastDispatchOptions) => void;
  dismissToast: (toastId: string) => void;
  dismissAllToasts: () => void;
  updateToast: (options: ToastUpdateOptions) => void;
}

export interface ToasterProps {
  toasterId?: string;
  position?: ToastPosition;
  className?: string;
  style?: CSSProperties;
}

export interface ToastProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  intent?: ToastIntent;
}

export interface ToastTitleProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

interface StoredToast {
  id: string;
  content: ReactNode;
  intent: ToastIntent;
  timeout: number;
  politeness: ToastPoliteness;
}

const DEFAULT_TOAST_TIMEOUT = 3000;
const EMPTY_TOASTS: StoredToast[] = [];
const toastStore = new Map<string, StoredToast[]>();
const toastListeners = new Map<string, Set<() => void>>();
const toastTimers = new Map<string, ReturnType<typeof setTimeout>>();
let toastSequence = 0;

function timerKey(toasterId: string, toastId: string): string {
  return `${toasterId}\u0000${toastId}`;
}

function readToasts(toasterId: string): StoredToast[] {
  return toastStore.get(toasterId) ?? EMPTY_TOASTS;
}

function notifyToasts(toasterId: string): void {
  const listeners = toastListeners.get(toasterId);
  if (!listeners) return;
  for (const listener of [...listeners]) listener();
}

function subscribeToasts(toasterId: string, listener: () => void): () => void {
  const listeners = toastListeners.get(toasterId) ?? new Set<() => void>();
  toastListeners.set(toasterId, listeners);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && toastListeners.get(toasterId) === listeners) {
      toastListeners.delete(toasterId);
    }
  };
}

function clearToastTimer(toasterId: string, toastId: string): void {
  const key = timerKey(toasterId, toastId);
  const timer = toastTimers.get(key);
  if (timer !== undefined) {
    clearTimeout(timer);
    toastTimers.delete(key);
  }
}

function removeToast(toasterId: string, toastId: string): void {
  clearToastTimer(toasterId, toastId);
  const list = toastStore.get(toasterId);
  if (!list) return;
  const next = list.filter((toast) => toast.id !== toastId);
  if (next.length === list.length) return;
  if (next.length === 0) toastStore.delete(toasterId);
  else toastStore.set(toasterId, next);
  notifyToasts(toasterId);
}

function scheduleToastRemoval(toasterId: string, toastId: string, timeout: number): void {
  clearToastTimer(toasterId, toastId);
  // `-1`, `0` and `Infinity` mean "stay until dismissed" in Fluent's API; only
  // positive finite durations schedule an automatic removal.
  if (!Number.isFinite(timeout) || timeout <= 0) return;
  const timer = setTimeout(() => {
    toastTimers.delete(timerKey(toasterId, toastId));
    removeToast(toasterId, toastId);
  }, timeout);
  toastTimers.set(timerKey(toasterId, toastId), timer);
}

function dispatchToastFor(
  toasterId: string,
  content: ReactNode,
  options: ToastDispatchOptions = {},
): void {
  const id = options.toastId ?? `ui-toast-${++toastSequence}`;
  const intent = options.intent ?? 'info';
  const timeout = options.timeout ?? DEFAULT_TOAST_TIMEOUT;
  const entry: StoredToast = {
    id,
    content,
    intent,
    timeout,
    politeness: options.politeness ?? (intent === 'error' ? 'assertive' : 'polite'),
  };
  const existingList = toastStore.get(toasterId) ?? [];
  const exists = existingList.some((toast) => toast.id === id);
  const nextList = exists
    ? existingList.map((toast) => (toast.id === id ? entry : toast))
    : [...existingList, entry];
  toastStore.set(toasterId, nextList);
  notifyToasts(toasterId);
  scheduleToastRemoval(toasterId, id, timeout);
}

function dismissAllToastsFor(toasterId: string): void {
  const list = toastStore.get(toasterId);
  if (!list) return;
  for (const toast of list) clearToastTimer(toasterId, toast.id);
  toastStore.delete(toasterId);
  notifyToasts(toasterId);
}

function updateToastFor(toasterId: string, options: ToastUpdateOptions): void {
  const list = toastStore.get(toasterId);
  if (!list) return;
  const existing = list.find((toast) => toast.id === options.toastId);
  if (!existing) return;
  const intent = options.intent ?? existing.intent;
  const timeout = options.timeout ?? existing.timeout;
  const updated: StoredToast = {
    ...existing,
    content: options.content !== undefined ? options.content : existing.content,
    intent,
    timeout,
    politeness:
      options.politeness ??
      (options.intent !== undefined
        ? intent === 'error'
          ? 'assertive'
          : 'polite'
        : existing.politeness),
  };
  toastStore.set(
    toasterId,
    list.map((toast) => (toast.id === updated.id ? updated : toast)),
  );
  notifyToasts(toasterId);
  if (options.timeout !== undefined) {
    scheduleToastRemoval(toasterId, updated.id, timeout);
  }
}

/**
 * Imperative toast controller for one toaster. The returned object is
 * referentially stable for a given `toasterId`, so callers may safely list
 * `dispatchToast` in `useCallback`/`useEffect` dependencies.
 */
export function useToastController(toasterId?: string): ToastController {
  const id = toasterId ?? 'default';
  return useMemo<ToastController>(
    () => ({
      dispatchToast: (content, options) => dispatchToastFor(id, content, options),
      dismissToast: (toastId) => removeToast(id, toastId),
      dismissAllToasts: () => dismissAllToastsFor(id),
      updateToast: (options) => updateToastFor(id, options),
    }),
    [id],
  );
}

function useToasts(toasterId: string): StoredToast[] {
  const subscribe = useCallback(
    (listener: () => void) => subscribeToasts(toasterId, listener),
    [toasterId],
  );
  const getSnapshot = useCallback(() => readToasts(toasterId), [toasterId]);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

interface ToastRuntime {
  intent: ToastIntent;
  politeness: ToastPoliteness;
  dismiss: () => void;
}

const ToastRuntimeContext = createContext<ToastRuntime | null>(null);

/** Visual toast card. Consumes intent/dismiss from the surrounding Toaster. */
export function Toast({ children, className, style, intent: intentProp }: ToastProps) {
  const styles = useStyles();
  const runtime = useContext(ToastRuntimeContext);
  const intent = intentProp ?? runtime?.intent ?? 'info';
  const politeness = runtime?.politeness ?? 'polite';
  const dismiss = runtime?.dismiss;

  return (
    <div
      className={mergeClasses(
        styles.toast,
        intentClass(styles, intent),
        'ui-toast',
        `ui-toast--${intent}`,
        className,
      )}
      style={style}
      role="status"
      aria-live={politeness}
      data-intent={intent}
    >
      <div className={styles.toastContent}>{children}</div>
      {dismiss !== undefined && (
        <button
          type="button"
          className={styles.toastClose}
          onClick={dismiss}
          aria-label="关闭通知"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Title line inside a Toast. */
export function ToastTitle({ children, className, style }: ToastTitleProps) {
  const styles = useStyles();
  return (
    <div
      className={mergeClasses(styles.toastTitle, 'ui-toast__title', className)}
      style={style}
    >
      {children}
    </div>
  );
}

function ToastEntry({ toast, toasterId }: { toast: StoredToast; toasterId: string }) {
  const styles = useStyles();
  const dismiss = useCallback(() => {
    removeToast(toasterId, toast.id);
  }, [toasterId, toast.id]);
  const runtime = useMemo<ToastRuntime>(
    () => ({
      intent: toast.intent,
      politeness: toast.politeness,
      dismiss,
    }),
    [toast.intent, toast.politeness, dismiss],
  );
  const isToastElement = isValidElement(toast.content) && toast.content.type === Toast;

  if (isToastElement) {
    return (
      <div className={styles.toastItem}>
        <ToastRuntimeContext.Provider value={runtime}>
          {toast.content}
        </ToastRuntimeContext.Provider>
      </div>
    );
  }

  // `dispatchToast` also accepts an arbitrary ReactNode. When it is not a
  // Toast component, this wrapper supplies the card, status role and class.
  return (
    <div
      className={mergeClasses(
        styles.toast,
        intentClass(styles, toast.intent),
        'ui-toast',
        `ui-toast--${toast.intent}`,
      )}
      role="status"
      aria-live={toast.politeness}
      data-intent={toast.intent}
    >
      <ToastRuntimeContext.Provider value={runtime}>
        {toast.content}
      </ToastRuntimeContext.Provider>
    </div>
  );
}

/**
 * Fixed toast viewport for one `toasterId`. Subscribes to the module store with
 * `useSyncExternalStore`, so StrictMode double-mounting and unmounts clean up
 * listeners correctly. Toasts dispatched before this component mounts are kept
 * in the store and appear as soon as it subscribes.
 */
export function Toaster({
  toasterId = 'default',
  position = 'top-end',
  className,
  style,
}: ToasterProps) {
  const styles = useStyles();
  const toasts = useToasts(toasterId);

  return (
    <div
      className={mergeClasses(
        styles.toaster,
        positionClass(styles, position),
        'ui-toaster',
        className,
      )}
      style={style}
      role="region"
      aria-label="通知"
      aria-live="polite"
      data-position={position}
    >
      {toasts.map((toast) => (
        <ToastEntry key={toast.id} toast={toast} toasterId={toasterId} />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Style class pickers (after `useStyles` so the return type is available)    */
/* -------------------------------------------------------------------------- */

function intentClass(styles: OverlayStyles, intent: ToastIntent): string {
  switch (intent) {
    case 'success':
      return styles.toastSuccess;
    case 'error':
      return styles.toastError;
    case 'warning':
      return styles.toastWarning;
    default:
      return styles.toastInfo;
  }
}

function positionClass(styles: OverlayStyles, position: ToastPosition): string {
  switch (position) {
    case 'top-start':
      return styles.toasterTopStart;
    case 'top':
      return styles.toasterTop;
    case 'bottom-end':
      return styles.toasterBottomEnd;
    case 'bottom-start':
      return styles.toasterBottomStart;
    case 'bottom':
      return styles.toasterBottom;
    default:
      return styles.toasterTopEnd;
  }
}
