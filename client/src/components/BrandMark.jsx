// Three book spines on a shelf: the BookSwap mark. Colours are the branch cover colours.
export default function BrandMark({ className = 'brand-mark' }) {
  return (
    <svg className={className} viewBox="0 0 26 26" aria-hidden="true">
      <rect x="2" y="7" width="6" height="16" rx="1" fill="#1d3a6b" />
      <rect x="10" y="2" width="6" height="21" rx="1" fill="#0e6b5e" />
      <rect x="18" y="9" width="6" height="14" rx="1" fill="#8c2b2b" />
      <rect x="0" y="23.5" width="26" height="2" rx="1" fill="currentColor" />
    </svg>
  );
}
