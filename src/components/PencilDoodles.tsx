interface DoodleProps {
  className?: string;
}

export function PencilGlyph({ className }: DoodleProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="rotate(42 32 32)">
        <rect
          x="22.5"
          y="9"
          width="19"
          height="10"
          rx="4"
          fill="#FF7D9F"
          stroke="#1B1622"
          strokeWidth="2.6"
        />
        <rect
          x="22.5"
          y="18"
          width="19"
          height="5"
          fill="#D9D4E6"
          stroke="#1B1622"
          strokeWidth="2.6"
        />
        <rect
          x="22.5"
          y="22.5"
          width="19"
          height="22"
          fill="#FFC83D"
          stroke="#1B1622"
          strokeWidth="2.6"
        />
        <path d="M36 23h5.5v21H36z" fill="#E7A521" />
        <path
          d="M22.5 44.5h19L32 56.5z"
          fill="#F3CE9C"
          stroke="#1B1622"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M29 51.5 32 56.5l3-5z" fill="#2B2534" />
      </g>
    </svg>
  );
}

export function Squiggle({ className }: DoodleProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 180 12"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3 8.2C18.5 2.2 31 11.4 49 6.2c17-4.9 30 4.8 48-0.6 17-5.3 30 5.5 48 0.6 10-2.8 20-2 29-4"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function sparklePath(cx: number, cy: number, r: number): string {
  const t = r * 0.2;
  return `M${cx} ${cy - r} Q${cx + t} ${cy - t} ${cx + r} ${cy} Q${cx + t} ${cy + t} ${cx} ${cy + r} Q${cx - t} ${cy + t} ${cx - r} ${cy} Q${cx - t} ${cy - t} ${cx} ${cy - r}Z`;
}

export function DoodleNote({ className }: DoodleProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 104"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="rotate(3 100 52)">
        <rect x="19" y="17" width="162" height="74" rx="9" fill="#FFC83D" />
        <path d="M28 85c1-3 3-3 4 0" stroke="#D99A1F" strokeWidth="2" strokeLinecap="round" />
        <path d="M170 24c1-3 3-3 4 0" stroke="#D99A1F" strokeWidth="2" strokeLinecap="round" />
        <rect
          x="78"
          y="8"
          width="46"
          height="17"
          rx="3"
          fill="#F7EEDB"
          opacity="0.72"
          transform="rotate(-4 101 16)"
        />
        <text
          x="100"
          y="59"
          textAnchor="middle"
          fontFamily="'Caveat Variable', 'Bradley Hand', cursive"
          fontWeight="700"
          fontSize="31"
          fill="#241E2E"
        >
          you got this!
        </text>
        <path
          d="M55 72c17 6 28-3 45 0 17 3 30 3 46-4"
          stroke="#241E2E"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>
      <path d={sparklePath(180, 16, 9)} fill="#7CE0C3" transform="rotate(12 180 16)" />
      <path d={sparklePath(14, 88, 7)} fill="#FF7D9F" transform="rotate(-10 14 88)" />
      <circle cx="187" cy="88" r="3" fill="#7FC8FF" />
    </svg>
  );
}

/** A small, friendly sketch used in empty states. */
export function EmptySketch({ className }: DoodleProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 190 130"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="95" cy="118" rx="54" ry="6" fill="#000" opacity="0.28" />
      <circle cx="95" cy="64" r="55" fill="#FFC83D" opacity="0.07" />
      <circle cx="95" cy="64" r="42" fill="none" stroke="#4A4358" strokeWidth="1.6" strokeDasharray="4 7" />
      <g transform="rotate(-5 95 62)">
        <rect
          x="55"
          y="21"
          width="80"
          height="86"
          rx="11"
          fill="#25212F"
          stroke="#50485F"
          strokeWidth="2.2"
        />
        <path
          d="M70 43c9-7 17 5 26-1s15 4 25 0"
          stroke="#FFC83D"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M70 60c8-6 15 4 23-1s15 3 22 0"
          stroke="#7FC8FF"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M70 77c9-6 16 4 24-1s12 3 20 0"
          stroke="#FF7D9F"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path d="M70 93c8-5 15 3 23-1" stroke="#7CE0C3" strokeWidth="3.6" strokeLinecap="round" />
      </g>
      <g transform="rotate(38 143 87)">
        <rect x="137" y="62" width="13" height="40" fill="#FFC83D" stroke="#1B1622" strokeWidth="2.4" />
        <rect x="137" y="54" width="13" height="8" rx="3" fill="#FF7D9F" stroke="#1B1622" strokeWidth="2.4" />
        <rect x="137" y="63" width="13" height="4" fill="#D9D4E6" stroke="#1B1622" strokeWidth="2.4" />
        <path d="M137 102h13l-6.5 13z" fill="#F3CE9C" stroke="#1B1622" strokeWidth="2.4" strokeLinejoin="round" />
      </g>
      <path d={sparklePath(38, 35, 11)} fill="#FFC83D" />
      <path d={sparklePath(158, 29, 7)} fill="#FF7D9F" />
      <path d={sparklePath(28, 82, 5.5)} fill="#7CE0C3" />
      <circle cx="164" cy="112" r="3.4" fill="#7FC8FF" />
    </svg>
  );
}

export function TipPencil({ className }: DoodleProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 90 90"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="rotate(32 45 45)">
        <rect x="35" y="8" width="20" height="12" rx="5" fill="#FF7D9F" stroke="#1B1622" strokeWidth="2.8" />
        <rect x="35" y="19" width="20" height="6" fill="#D9D4E6" stroke="#1B1622" strokeWidth="2.8" />
        <rect x="35" y="25" width="20" height="36" fill="#FFC83D" stroke="#1B1622" strokeWidth="2.8" />
        <path d="M48.5 25.5H55V61h-6.5z" fill="#E7A521" />
        <path d="M35 61h20L45 80z" fill="#F3CE9C" stroke="#1B1622" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M41 73.5 45 80l4-6.5z" fill="#2B2534" />
      </g>
    </svg>
  );
}
