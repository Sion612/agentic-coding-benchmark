export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="7" fill="#141619" />
      <rect x="6.5" y="16.5" width="4.5" height="9" rx="1" fill="#0D7A5F" />
      <rect x="13.75" y="11" width="4.5" height="14.5" rx="1" fill="#2554C7" />
      <rect x="21" y="6.5" width="4.5" height="19" rx="1" fill="#C2571A" />
    </svg>
  );
}
