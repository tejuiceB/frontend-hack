import React from 'react';

/** Decorative Desert Gold compass rings from Lovable TawteenPro Design Studio */
export function CompassRings({ className = '' }: { readonly className?: string }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 400 400"
      fill="none"
      className={`lv-compass-rings ${className}`.trim()}
      aria-hidden="true">
      {[60, 110, 160, 198].map((r) => (
        <circle
          key={r}
          cx="200"
          cy="200"
          r={r}
          stroke="#EAD2A4"
          strokeWidth="1"
          opacity={0.28}
        />
      ))}
      <path
        d="M200 20l34 146 146 34-146 34-34 146-34-146-146-34 146-34z"
        stroke="#EAD2A4"
        strokeWidth="1"
        opacity="0.4"
      />
      <path
        d="M200 90l22 88 88 22-88 22-22 88-22-88-88-22 88-22z"
        fill="#C8963E"
        opacity="0.16"
      />
    </svg>
  );
}
