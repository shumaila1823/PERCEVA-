import React from 'react';

export const PercevaMark: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <circle cx="32" cy="32" r="26" stroke="#18A874" strokeWidth="2.5" strokeOpacity="0.6" />
    <circle cx="32" cy="32" r="17" stroke="#A7F3C5" strokeWidth="2" strokeOpacity="0.9" />
    <path
      d="M11 32c5.5-8.5 13-13 21-13s15.5 4.5 21 13c-5.5 8.5-13 13-21 13s-15.5-4.5-21-13Z"
      stroke="#D7FAE5"
      strokeWidth="1.5"
      strokeOpacity="0.55"
    />
    <circle cx="32" cy="32" r="6" fill="#A7F3C5" />
  </svg>
);
