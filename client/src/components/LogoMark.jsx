// Vector version of the C-Tracker pin logo (logo.png has a grey background, so this is used at small sizes).
export default function LogoMark({ size = 36, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ctPin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3aa0ff" />
          <stop offset="1" stopColor="#0a6cff" />
        </linearGradient>
      </defs>
      <path d="M32 3C19.3 3 9 13.1 9 25.6 9 42.6 32 61 32 61s23-18.4 23-35.4C55 13.1 44.7 3 32 3z" fill="url(#ctPin)" />
      <circle cx="32" cy="25.5" r="13" fill="#fff" />
      <text x="32" y="31.5" textAnchor="middle" fontFamily="'Baloo 2', Nunito, sans-serif" fontWeight="800" fontSize="18" fill="#0a6cff">C</text>
    </svg>
  );
}
