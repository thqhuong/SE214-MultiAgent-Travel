import React from 'react';

export interface IconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

const strokeProps = (size: number, className?: string, style?: React.CSSProperties) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
  style,
  'aria-hidden': true as const,
});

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

export const ArrowRightIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M5 12h14" />
    <path d="M13 6l6 6-6 6" />
  </svg>
);

export const ArrowUpRightIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M7 17L17 7" />
    <path d="M8 7h9v9" />
  </svg>
);

export const ArrowLeftIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M19 12H5" />
    <path d="M11 6l-6 6 6 6" />
  </svg>
);

export const CaretDoubleRightIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M6 7l5 5-5 5" />
    <path d="M13 7l5 5-5 5" />
  </svg>
);

export const SparkleIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M12 3l1.75 5.25L19 10l-5.25 1.75L12 17l-1.75-5.25L5 10l5.25-1.75L12 3Z" />
    <path d="M18.5 16l.75 2 2 .75-2 .75-.75 2-.75-2-2-.75 2-.75.75-2Z" />
  </svg>
);

export const CheckCircleIcon: React.FC<IconProps> = ({ size = 18, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <circle cx="12" cy="12" r="9.25" />
    <path d="M8.5 12.25l2.35 2.35 4.75-5" />
  </svg>
);

export const AlertCircleIcon: React.FC<IconProps> = ({ size = 18, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <circle cx="12" cy="12" r="9.25" />
    <path d="M12 8v4.75M12 16h.01" />
  </svg>
);

export const TriangleAlertIcon: React.FC<IconProps> = ({ size = 18, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M10.7 4.4a1.5 1.5 0 0 1 2.6 0l7.1 12.5a1.5 1.5 0 0 1-1.3 2.25H4.9a1.5 1.5 0 0 1-1.3-2.25L10.7 4.4Z" />
    <path d="M12 9.5v4M12 16.25h.01" />
  </svg>
);

export const ClockIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.25V12l3.25 2" />
  </svg>
);

export const CalendarIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M8 3.25v3.5M16 3.25v3.5M3.5 9.75h17" />
  </svg>
);

export const UsersIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <circle cx="9.25" cy="8.5" r="3" />
    <path d="M3.75 19a5.5 5.5 0 0 1 11 0" />
    <circle cx="16.5" cy="9.25" r="2.25" />
    <path d="M17.25 14a4.25 4.25 0 0 1 3.5 4.2" />
  </svg>
);

export const WalletIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <rect x="3" y="6" width="18" height="13" rx="2" />
    <path d="M15.5 12.5h5.5M5.5 6l9-2.25a1.5 1.5 0 0 1 1.85 1.1L16.75 6" />
    <circle cx="16.75" cy="12.5" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

export const MapPinIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M12 21s6.5-5.7 6.5-11a6.5 6.5 0 1 0-13 0c0 5.3 6.5 11 6.5 11Z" />
    <circle cx="12" cy="10" r="2.25" />
  </svg>
);

export const CarIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M5 14.5l1.4-4.6A2 2 0 0 1 8.3 8.5h7.4a2 2 0 0 1 1.9 1.4l1.4 4.6" />
    <rect x="3.5" y="13.5" width="17" height="4.5" rx="1.5" />
    <path d="M6.5 18v1.5M17.5 18v1.5M6.75 15.75h.01M17.25 15.75h.01" />
  </svg>
);

export const MotorbikeIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <circle cx="6" cy="16.5" r="3" />
    <circle cx="18" cy="16.5" r="3" />
    <path d="M6 16.5l3.5-5.5h4.2l2.3 3.5M13.2 11l1.8-3h2.2M8.5 11h3" />
  </svg>
);

export const TrainIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <rect x="5.5" y="3.5" width="13" height="14" rx="3" />
    <path d="M5.5 10.5h13M8.5 14.25h.01M15.5 14.25h.01M8 17.5L5.5 21M16 17.5l2.5 3.5" />
  </svg>
);

export const FlightIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M3.5 13.5l17-5.5-5 10.5-3.2-3.8-4.3 2.3.5-3.5-5-0Z" />
  </svg>
);

export const WalkIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <circle cx="12.5" cy="5.5" r="1.75" />
    <path d="M12 8.5l-2 4.5-3 6M12 8.5l2.5 3.2 3 1.3M10 13l3.2 2.2 1.8 4.8" />
  </svg>
);

export const BookOpenIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M3.5 5.5h5.75A2.75 2.75 0 0 1 12 8.25v11.25a2.25 2.25 0 0 0-2.25-2.25H3.5V5.5Z" />
    <path d="M20.5 5.5h-5.75A2.75 2.75 0 0 0 12 8.25v11.25a2.25 2.25 0 0 1 2.25-2.25h6.25V5.5Z" />
  </svg>
);

export const ShieldCheckIcon: React.FC<IconProps> = ({ size = 18, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M12 3.5l7 2.8v5.4c0 4.5-3 8.1-7 9.3-4-1.2-7-4.8-7-9.3V6.3l7-2.8Z" />
    <path d="M9 12.25l2 2 4-4.25" />
  </svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M12 4.5v10.5M7.75 11.25L12 15.5l4.25-4.25M4.5 18.5h15" />
  </svg>
);

export const SlidersIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M4 7h16M4 17h16M8.5 4.75v4.5M15.5 14.75v4.5" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 18, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const RefreshIcon: React.FC<IconProps> = ({ size = 15, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M20 11a8 8 0 0 0-14.2-4.6L4 8.5M4 4.5v4h4M4 13a8 8 0 0 0 14.2 4.6L20 15.5M20 19.5v-4h-4" />
  </svg>
);

export const RotateCcwIcon: React.FC<IconProps> = ({ size = 15, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M4.5 9.5A7.5 7.5 0 1 1 6.2 16.2M4.5 4.5v5h5" />
  </svg>
);

export const PlusIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const MinusIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M5 12h14" />
  </svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M9.5 6.5L15 12l-5.5 5.5" />
  </svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ size = 16, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M6.5 9.5L12 15l5.5-5.5" />
  </svg>
);

export const MenuIcon: React.FC<IconProps> = ({ size = 18, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

export const LayersIcon: React.FC<IconProps> = ({ size = 18, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <polygon points="12 3 21 8 12 13 3 8 12 3" />
    <path d="M3 13l9 5 9-5" />
    <path d="M3 17.5l9 5 9-5" />
  </svg>
);

export const ActivityIcon: React.FC<IconProps> = ({ size = 18, className, style }) => (
  <svg {...strokeProps(size, className, style)}>
    <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />
  </svg>
);
