/** Three stacked strokes: the layers of a backend request. */
export function Logo({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
      <path d="m3 7 15 7 15-7M3 15l15 7 15-7M3 23l15 7 15-7" stroke="#3DDC97" strokeWidth="3.4" fill="none" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * The Rust book mascot: a hermit crab carrying a laptop as its shell.
 * Original artwork drawn for this project (see docs/assets.md).
 */
export function CrabMascot({ title, className }: { title: string; className?: string }) {
  return (
    <svg viewBox="0 0 160 120" role="img" aria-label={title} className={className}>
      <title>{title}</title>
      <rect x="62" y="14" width="66" height="44" rx="4" fill="#142D24" />
      <rect x="67" y="19" width="56" height="34" rx="2" fill="#0B1A15" />
      <path d="M73 28h18M73 35h30M73 42h22" stroke="#8CDFBD" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M54 58h82l-6 8H60z" fill="#142D24" />
      <ellipse cx="74" cy="78" rx="34" ry="20" fill="#E4572E" />
      <ellipse cx="74" cy="74" rx="26" ry="11" fill="#F07A55" />
      <path d="M62 60v-12M80 60v-12" stroke="#142D24" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="62" cy="46" r="5" fill="#FAFAF6" stroke="#142D24" strokeWidth="2.4" />
      <circle cx="80" cy="46" r="5" fill="#FAFAF6" stroke="#142D24" strokeWidth="2.4" />
      <circle cx="63" cy="46" r="2" fill="#142D24" />
      <circle cx="81" cy="46" r="2" fill="#142D24" />
      <path d="M42 74c-10-2-16-10-14-18" stroke="#E4572E" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M22 50c4-4 12-2 12 4l-8 4z" fill="#E4572E" />
      <path d="M106 76c10 0 16-6 18-12" stroke="#E4572E" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M52 92l-12 14M62 96l-6 16M86 96l6 16M96 92l12 14" stroke="#C8431F" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  )
}
