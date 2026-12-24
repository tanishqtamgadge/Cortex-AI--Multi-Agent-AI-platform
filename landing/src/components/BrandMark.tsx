export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1" y="1" width="30" height="30" rx="9" className="brand-mark__tile" />
      <path d="M16 6.1 25.1 10.7v6.5L16 21.8 6.9 17.2v-6.5L16 6.1Z" className="brand-mark__face" />
      <path d="m6.9 10.7 9.1 4.6 9.1-4.6M16 15.3v6.5" className="brand-mark__edge" />
      <circle cx="25.4" cy="8.3" r="3.1" className="brand-mark__signal" />
    </svg>
  )
}
