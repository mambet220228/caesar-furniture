interface MonogramProps {
  size?: number;
  className?: string;
}

/** Фирменная монограмма CS с лаконичным лавровым мотивом. */
export function Monogram({ size = 40, className = "" }: MonogramProps) {
  const leaves: { x: number; y: number; r: number }[] = [
    { x: 12.2, y: 33.2, r: -48 },
    { x: 15.9, y: 35.6, r: -32 },
    { x: 20.1, y: 36.9, r: -14 },
    { x: 35.8, y: 33.2, r: 48 },
    { x: 32.1, y: 35.6, r: 32 },
    { x: 27.9, y: 36.9, r: 14 },
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label="Монограмма CAESAR FURNITURE"
      className={className}
    >
      <circle cx="24" cy="24" r="22.5" stroke="#C8A45D" strokeOpacity="0.65" />
      <circle cx="24" cy="24" r="19" stroke="#C8A45D" strokeOpacity="0.18" />
      <text
        x="24"
        y="27.5"
        textAnchor="middle"
        fontFamily="'Playfair Display', Georgia, serif"
        fontSize="16"
        fontWeight="700"
        letterSpacing="1.5"
        fill="#E1C785"
      >
        CS
      </text>
      {leaves.map((l, i) => (
        <ellipse
          key={i}
          cx={l.x}
          cy={l.y}
          rx="1.1"
          ry="2.6"
          transform={`rotate(${l.r} ${l.x} ${l.y})`}
          fill="#C8A45D"
          fillOpacity="0.85"
        />
      ))}
    </svg>
  );
}
