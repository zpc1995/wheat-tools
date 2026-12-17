/**
 * Tooltip with a real floating bubble.
 *
 * The first local replacement only moved the text onto `aria-label` and the
 * native `title` attribute. That kept the accessible name but lost the visible
 * styled hint entirely (and native tooltips cannot be styled, follow the
 * soft-plastic language or show reliably on keyboard focus). This version
 * portals a real bubble to `document.body` while still cloning the single child
 * instead of wrapping it: many tooltips sit directly inside toolbar rows and
 * flex/grid layouts, where an extra inline wrapper changes sizing.
 *
 * Behaviour:
 *   - hover opens after `showDelay`, focus opens immediately;
 *   - mouse leave / blur closes after `hideDelay`, Escape closes at once;
 *   - the bubble is measured in a layout effect and flipped above/below and
 *     clamped horizontally so it never leaves the viewport;
 *   - `relationship="label"` still provides the child's accessible name via
 *     `aria-label` when the child has none; `"description"` links the bubble
 *     with `aria-describedby` while it is open; `"inaccessible"` leaves both
 *     the child and the tooltip untouched.
 */
import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId as useReactId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { makeStyles } from './styling';

export type TooltipRelationship = 'label' | 'description' | 'inaccessible';

export interface TooltipProps {
  /** Tooltip text (or node whose text is used as the accessible label). */
  content: ReactNode;
  /**
   * `label` names an icon-only trigger via `aria-label`; `description` links the
   * bubble as a description; `inaccessible` leaves the trigger untouched.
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

const DEFAULT_SHOW_DELAY = 250;
const DEFAULT_HIDE_DELAY = 100;
const GAP = 8;
const VIEWPORT_PADDING = 8;

type Placement = 'top' | 'bottom';

interface BubbleLayout {
  left: number;
  top: number;
  placement: Placement;
  arrowLeft: number;
}

const useStyles = makeStyles({
  bubble: {
    position: 'fixed',
    zIndex: 1000,
    maxWidth: '280px',
    padding: '8px 12px',
    borderRadius: '10px',
    backgroundColor: '#262B38',
    color: '#F7F8FC',
    fontFamily:
      "'Segoe UI Variable Text', 'Segoe UI', system-ui, -apple-system, 'Microsoft YaHei UI', 'PingFang SC', sans-serif",
    fontSize: '12px',
    fontWeight: 400,
    lineHeight: 1.55,
    letterSpacing: '0.01em',
    textAlign: 'left',
    wordBreak: 'break-word',
    whiteSpace: 'normal',
    boxShadow:
      '0 8px 24px rgba(32, 38, 54, 0.28), 0 2px 6px rgba(32, 38, 54, 0.18)',
    pointerEvents: 'none',
  },
  arrow: {
    position: 'absolute',
    width: '10px',
    height: '10px',
    borderRadius: '2px',
    backgroundColor: '#262B38',
    transform: 'rotate(45deg)',
  },
});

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

type TriggerHandlers = {
  onMouseEnter?: (event: ReactMouseEvent<HTMLElement>) => void;
  onMouseLeave?: (event: ReactMouseEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
};

export function Tooltip({
  content,
  relationship = 'label',
  withArrow = false,
  showDelay = DEFAULT_SHOW_DELAY,
  hideDelay = DEFAULT_HIDE_DELAY,
  children,
  onVisibleChange,
}: TooltipProps) {
  const styles = useStyles();
  const tooltipId = `ui-tooltip-${useReactId().replace(/:/g, '')}`;

  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [layout, setLayout] = useState<BubbleLayout | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);

  const showTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoveredRef = useRef(false);
  const visibleRef = useRef(false);
  const onVisibleChangeRef = useRef(onVisibleChange);
  onVisibleChangeRef.current = onVisibleChange;

  const clearShowTimer = useCallback(() => {
    if (showTimerRef.current !== null) {
      clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
  }, []);
  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const setVisible = useCallback((next: boolean) => {
    if (visibleRef.current === next) return;
    visibleRef.current = next;
    onVisibleChangeRef.current?.(next);
  }, []);

  const openNow = useCallback(
    (element: HTMLElement) => {
      clearShowTimer();
      clearHideTimer();
      setAnchorEl(element);
      setOpen(true);
      setVisible(true);
    },
    [clearHideTimer, clearShowTimer, setVisible],
  );

  const scheduleOpen = useCallback(
    (element: HTMLElement) => {
      clearShowTimer();
      clearHideTimer();
      if (showDelay <= 0) {
        openNow(element);
        return;
      }
      showTimerRef.current = setTimeout(() => {
        showTimerRef.current = null;
        openNow(element);
      }, showDelay);
    },
    [clearHideTimer, clearShowTimer, openNow, showDelay],
  );

  const closeNow = useCallback(() => {
    clearShowTimer();
    clearHideTimer();
    setOpen(false);
    setVisible(false);
  }, [clearHideTimer, clearShowTimer, setVisible]);

  const scheduleClose = useCallback(() => {
    clearShowTimer();
    clearHideTimer();
    if (hideDelay <= 0) {
      closeNow();
      return;
    }
    hideTimerRef.current = setTimeout(() => {
      hideTimerRef.current = null;
      setOpen(false);
      setVisible(false);
    }, hideDelay);
  }, [clearHideTimer, clearShowTimer, closeNow, hideDelay, setVisible]);

  // Clear pending timers if the component goes away mid-delay.
  useEffect(
    () => () => {
      if (showTimerRef.current !== null) clearTimeout(showTimerRef.current);
      if (hideTimerRef.current !== null) clearTimeout(hideTimerRef.current);
    },
    [],
  );

  // Measure the bubble and place it above (or below) the trigger. Runs in a
  // layout effect so the hidden first paint is updated before the browser
  // shows the frame — no flash at 0,0.
  const updateLayout = useCallback(() => {
    const anchor = anchorEl;
    const bubble = bubbleRef.current;
    if (!anchor || !bubble || !anchor.isConnected) return;
    const rect = anchor.getBoundingClientRect();
    const bubbleRect = bubble.getBoundingClientRect();
    const width = bubbleRect.width || bubble.offsetWidth;
    const height = bubbleRect.height || bubble.offsetHeight;

    let placement: Placement = 'top';
    if (rect.top - height - GAP < VIEWPORT_PADDING) placement = 'bottom';

    let top = placement === 'top' ? rect.top - height - GAP : rect.bottom + GAP;
    if (top + height > window.innerHeight - VIEWPORT_PADDING) {
      top = Math.max(VIEWPORT_PADDING, window.innerHeight - height - VIEWPORT_PADDING);
    }

    const anchorCenter = rect.left + rect.width / 2;
    let left = anchorCenter - width / 2;
    left = Math.min(
      Math.max(VIEWPORT_PADDING, left),
      Math.max(VIEWPORT_PADDING, window.innerWidth - width - VIEWPORT_PADDING),
    );
    const arrowLeft = Math.min(Math.max(10, anchorCenter - left), Math.max(10, width - 10));

    setLayout((previous) => {
      if (
        previous &&
        previous.left === left &&
        previous.top === top &&
        previous.placement === placement &&
        previous.arrowLeft === arrowLeft
      ) {
        return previous;
      }
      return { left, top, placement, arrowLeft };
    });
  }, [anchorEl]);

  useLayoutEffect(() => {
    if (!open || !anchorEl) {
      setLayout(null);
      return;
    }
    updateLayout();
    const onScroll = () => updateLayout();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open, anchorEl, content, relationship, updateLayout]);

  const handleMouseEnter = useCallback(
    (event: ReactMouseEvent<HTMLElement>) => {
      hoveredRef.current = true;
      scheduleOpen(event.currentTarget);
    },
    [scheduleOpen],
  );
  const handleMouseLeave = useCallback(() => {
    hoveredRef.current = false;
    scheduleClose();
  }, [scheduleClose]);
  const handleFocus = useCallback(
    (event: FocusEvent<HTMLElement>) => {
      if (!hoveredRef.current) openNow(event.currentTarget);
    },
    [openNow],
  );
  const handleBlur = useCallback(() => {
    if (!hoveredRef.current) scheduleClose();
  }, [scheduleClose]);
  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Escape' && open) closeNow();
    },
    [closeNow, open],
  );

  // Early returns are safe after all hooks; an unsupported child must not break
  // the hook order across renders.
  const items = Children.toArray(children);
  if (items.length !== 1 || !isValidElement(items[0])) {
    return <>{children}</>;
  }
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
  const existingHandlers = existing as TriggerHandlers;
  const nextProps: Record<string, unknown> = {
    onMouseEnter: (event: ReactMouseEvent<HTMLElement>) => {
      existingHandlers.onMouseEnter?.(event);
      handleMouseEnter(event);
    },
    onMouseLeave: (event: ReactMouseEvent<HTMLElement>) => {
      existingHandlers.onMouseLeave?.(event);
      handleMouseLeave();
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      existingHandlers.onFocus?.(event);
      handleFocus(event);
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      existingHandlers.onBlur?.(event);
      handleBlur();
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      existingHandlers.onKeyDown?.(event);
      handleKeyDown(event);
    },
  };

  if (relationship === 'label') {
    if (!existing['aria-label'] && !existing['aria-labelledby']) {
      nextProps['aria-label'] = text;
    }
  } else if (relationship === 'description' && open) {
    const previous = existing['aria-describedby'];
    nextProps['aria-describedby'] =
      typeof previous === 'string' && previous !== ''
        ? `${previous} ${tooltipId}`
        : tooltipId;
  }

  const bubble =
    open && anchorEl && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={bubbleRef}
            id={tooltipId}
            role="tooltip"
            className={styles.bubble}
            style={{
              left: layout?.left ?? 0,
              top: layout?.top ?? 0,
              visibility: layout ? 'visible' : 'hidden',
            }}
          >
            {content}
            {withArrow ? (
              <span
                aria-hidden="true"
                className={styles.arrow}
                style={{
                  left: layout?.arrowLeft ?? 0,
                  ...(layout?.placement === 'bottom' ? { top: '-5px' } : { bottom: '-5px' }),
                }}
              />
            ) : null}
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      {cloneElement(child, nextProps as Partial<Record<string, unknown>>)}
      {bubble}
    </>
  );
}
