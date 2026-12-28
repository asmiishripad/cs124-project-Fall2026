/** Small line icons drawn in the current text color. Decorative, so hidden from screen readers. */
const PATHS = {
  snowflake:
    'M12 2v20M4.5 6.5l15 11M4.5 17.5l15-11M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5M3 9.5l1.5 3.5L3 16.5M21 9.5l-1.5 3.5 1.5 3.5',
  rain: 'M7 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 15H7zM8 18l-1 3M12 18l-1 3M16 18l-1 3',
  snow: 'M7 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 14H7zM8 18h.01M12 18h.01M16 18h.01M10 21h.01M14 21h.01',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  tag: 'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9zM7.5 7.5h.01',
} as const

export type IconName = keyof typeof PATHS

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

export default Icon
