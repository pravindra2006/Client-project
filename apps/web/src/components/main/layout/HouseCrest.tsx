export function HouseCrest() {
  return (
    <svg viewBox="0 0 44 44" className="h-10 w-10 shrink-0" aria-hidden="true">
      <circle
        cx="22"
        cy="22"
        r="20"
        className="fill-ivory stroke-indigo"
        strokeWidth="1.5"
      />
      <circle
        cx="22"
        cy="22"
        r="16.5"
        fill="none"
        className="stroke-champagne"
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />
      <text
        x="22"
        y="16"
        textAnchor="middle"
        fontFamily="Georgia, serif"
        fontSize="7"
        fontWeight="700"
        className="fill-locked"
      >
        Dev
      </text>
      <text
        x="22"
        y="27"
        textAnchor="middle"
        fontFamily="Georgia, serif"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="0.5"
        className="fill-charcoal"
      >
        ASHISH
      </text>
      <line
        x1="10"
        y1="30"
        x2="34"
        y2="30"
        className="stroke-locked"
        strokeWidth="1.2"
      />
    </svg>
  );
}
