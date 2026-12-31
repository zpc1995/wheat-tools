import { makeStyles } from '@ui';

const useStyles = makeStyles({
  root: {
    display: 'block',
    flex: 'none',
  },
});

interface BrandMarkProps {
  /** Rendered size in pixels; the art is drawn on a 24×24 grid. */
  size?: number;
  className?: string;
}

/**
 * Product mark: a geometric "W" on a warm orange tile.
 *
 * The mark stays legible at 16px (browser tab / favicon size), where detailed
 * glyphs collapse into noise, and it ties directly to the `wheat.chat` name.
 * The warm gradient matches the Bento accent family; the white W keeps a high
 * contrast against both stops.
 */
export function BrandMark({ size = 32, className }: BrandMarkProps) {
  const styles = useStyles();
  const gradientId = `brand-mark-${size}`;

  return (
    <svg
      className={className ? `${styles.root} ${className}` : styles.root}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label="麦工具"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#FF9F0A" />
          <stop offset="55%" stopColor="#FF7A2F" />
          <stop offset="100%" stopColor="#FF5E3A" />
        </linearGradient>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="7"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M6.2 7.6 L8.55 16.4 L12 9.6 L15.45 16.4 L17.8 7.6"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
