export default function Logo({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M4 14.5 16 4l12 10.5V28a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V14.5Z"
            stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="16" cy="17.5" r="2.4" fill="var(--glow)" />
      <path d="M11.5 21.2a6 6 0 0 1 0-7.4M20.5 13.8a6 6 0 0 1 0 7.4"
            stroke="var(--glow)" strokeWidth="1.8" strokeLinecap="round" opacity=".7" />
    </svg>
  )
}