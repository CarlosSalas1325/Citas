/**
 * FastDate brand mark: a schedule/table icon (header + grid of checked cells) inside a
 * circle outline. Pure black-on-white so it matches this app's monochrome design tokens
 * (see src/index.css) without needing separate light/dark variants.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label="FastDate"
    >
      <circle cx="50" cy="50" r="46" fill="white" stroke="black" strokeWidth="3.5" />

      {/* Table: header bar + 4x3 grid, rounded corners on the outer edge only */}
      <g transform="translate(24, 23)">
        <rect
          x="0"
          y="0"
          width="52"
          height="54"
          rx="6"
          fill="white"
          stroke="black"
          strokeWidth="3"
        />
        <path d="M3 6a6 6 0 0 1 6-6h34a6 6 0 0 1 6 6v7H3z" fill="black" />
        <text
          x="26"
          y="9.5"
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          fill="white"
          fontFamily="Arial, sans-serif"
        >
          FastDate
        </text>

        {/* grid lines: 4 columns x 3 rows below the header */}
        <g stroke="black" strokeWidth="1.5">
          <line x1="13" y1="13" x2="13" y2="54" />
          <line x1="26" y1="13" x2="26" y2="54" />
          <line x1="39" y1="13" x2="39" y2="54" />
          <line x1="0" y1="26.3" x2="52" y2="26.3" />
          <line x1="0" y1="39.6" x2="52" y2="39.6" />
        </g>

        {/* checkmarks in a few cells, echoing a filled schedule */}
        <path
          d="M16 19.5l2.6 2.6L23.5 17"
          fill="none"
          stroke="black"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M29 32.8l2.6 2.6 4.9-5.1"
          fill="none"
          stroke="black"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M3 46.1l2.6 2.6 4.9-5.1"
          fill="none"
          stroke="black"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** "FastDate" wordmark — plain text, sized/colored by the caller via className. */
export function Wordmark({ className }: { className?: string }) {
  return <span className={className}>FastDate</span>;
}
