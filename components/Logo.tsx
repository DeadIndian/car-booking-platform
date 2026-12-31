// The Raj Drives mark: an R whose leg is a road. Also used for the app icons (public/icon.svg).
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <rect width="48" height="48" rx="11" fill="#ffb400" />
      <path d="M11 39V9h15.5c7 0 11.5 4 11.5 10.2 0 4.6-2.5 7.9-6.7 9.3L40 39H29.5l-7.3-9.5H20V39Zm9-17h5.5c2.3 0 3.700-1.1 3.700-3s-1.4-3-3.7-3H20Z" fill="#0b0b0c" />
      <path d="m27.2 30.5 2 2.6m1.800 2.300 1.6 2.100" stroke="#ffb400" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export const Logo = () => (
  <span className="logo" translate="no"><Mark />Raj Drives</span>
)
