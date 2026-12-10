export function HumanSilhouette() {
  return (
    <g fill="url(#humanSilhouetteFill)" stroke="#F4F1EA" strokeOpacity="0.22" strokeWidth="1.2">
      <defs>
        <linearGradient id="humanSilhouetteFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F4F1EA" />
          <stop offset="100%" stopColor="#CFC9BE" />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="22" rx="13" ry="17" />
      <path d="M52 36h16l3 17H49l3-17Z" />

      <path d="M42 50Q60 42 78 50l12 8q4 4 2 12l-10 42q-2 8-8 12l-2 22H48l-2-22q-6-4-8-12L28 70q-2-8 2-12l12-8Z" />

      <path d="M30 58q-8 2-11 14l-7 50q-1 8 4 11 5 3 7-5l8-40 7-22-8-8Z" />
      <path d="M90 58q8 2 11 14l7 50q1 8-4 11-5 3-7-5l-8-40-7-22 8-8Z" />
      <ellipse cx="16" cy="136" rx="6" ry="9" />
      <ellipse cx="104" cy="136" rx="6" ry="9" />

      <path d="M45 138q15-4 30 0l3 24-5 34-3 34h-12l-1-46-2 46H43l-3-34-3-34 8-24Z" />
      <rect x="38" y="226" width="21" height="11" rx="5" />
      <rect x="61" y="226" width="21" height="11" rx="5" />
    </g>
  );
}
