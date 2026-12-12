import React from 'react';

export interface IconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const VietRouteMark: React.FC<IconProps> = ({ size = 28, className, style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <rect width="28" height="28" rx="6" fill="#00997A" />
    <path
      d="M14 5.5L19.5 14L14 22.5L8.5 14L14 5.5Z"
      stroke="#FFFFFF"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="14" cy="14" r="2.2" fill="#FFFFFF" />
  </svg>
);
