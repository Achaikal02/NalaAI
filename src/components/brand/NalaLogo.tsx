type NalaLogoProps = {
  className?: string
  strokeWidth?: number // 12 default; 14 untuk ukuran kecil (tinggi ≤ 40px)
}

/** Wordmark NALA: kapital geometris, kedua A tanpa garis tengah, monoline, warna dari currentColor. */
export function NalaLogo({ className = 'h-8 w-auto', strokeWidth = 12 }: NalaLogoProps) {
  return (
    <svg
      viewBox="0 -8 416 136"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="Nala"
      className={className}
    >
      <path d="M6 120V0l74 120V0" />
      <path d="M110 120L155 0l45 120" />
      <path d="M230 0v120h60" />
      <path d="M320 120L365 0l45 120" />
    </svg>
  )
}
